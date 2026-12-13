import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import { signSessionToken, isAdminEmail } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const action = body.action as "send" | "verify" | "logout";

    if (action === "logout") {
      const res = NextResponse.json({ ok: true });
      res.cookies.delete("byfabia_session");
      return res;
    }

    const email = String(body.email || "").toLowerCase().trim();
    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Informe um e-mail válido." }, { status: 400 });
    }

    await connectDB();

    if (action === "send") {
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
      const role = isAdminEmail(email) ? "admin" : "customer";

      await User.findOneAndUpdate(
        { email },
        {
          $set: {
            email,
            role,
            otpCode: code,
            otpExpiresAt: expiresAt,
          },
        },
        { upsert: true, new: true }
      );

      let emailSent = false;
      if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
        try {
          const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT || 465),
            secure: Number(process.env.SMTP_PORT || 465) === 465,
            auth: {
              user: process.env.SMTP_USER,
              pass: process.env.SMTP_PASS,
            },
          });

          await transporter.sendMail({
            from: process.env.SMTP_FROM || process.env.SMTP_USER,
            to: email,
            subject: `BYFABIA — Código de acesso: ${code}`,
            html: `<p>Seu código de acesso BYFABIA é: <strong>${code}</strong></p>`,
          });
          emailSent = true;
        } catch (err) {
          console.error("Erro SMTP:", err);
        }
      }

      return NextResponse.json({
        ok: true,
        message: emailSent ? "Código enviado para o seu e-mail." : "Código gerado para acesso.",
        devCode: emailSent ? undefined : code,
      });
    }

    if (action === "verify") {
      const code = String(body.code || "").trim();
      const user = await User.findOne({ email });

      if (!user || !user.otpCode || !user.otpExpiresAt) {
        return NextResponse.json({ error: "Solicite um novo código." }, { status: 400 });
      }

      if (new Date() > new Date(user.otpExpiresAt)) {
        return NextResponse.json({ error: "Código expirado." }, { status: 400 });
      }

      if (user.otpCode !== code) {
        return NextResponse.json({ error: "Código inválido." }, { status: 401 });
      }

      const role = isAdminEmail(email) ? "admin" : "customer";
      user.otpCode = undefined;
      user.otpExpiresAt = undefined;
      user.role = role;
      await user.save();

      const token = await signSessionToken({
        email,
        role,
        name: user.name || (role === "admin" ? "BYFABIA Ateliê" : "Cliente BYFABIA"),
      });

      const response = NextResponse.json({
        ok: true,
        role,
        redirectTo: role === "admin" ? "/admin" : "/perfil",
      });

      response.cookies.set("byfabia_session", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });

      return response;
    }

    return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
  } catch (error) {
    console.error("Erro 2FA:", error);
    return NextResponse.json({ error: "Erro ao processar autenticação." }, { status: 500 });
  }
}
