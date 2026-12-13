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
            subject: `Seu código de acesso ByFabia: ${code}`,
            html: `
              <div style="font-family: Georgia, serif; max-width: 480px; margin: 0 auto; padding: 32px; background: #FAF8F5; border: 1px solid #E6DFD3; color: #2C251E;">
                <h2 style="letter-spacing: 0.15em; text-transform: uppercase; font-size: 18px; margin-bottom: 16px;">ByFabia</h2>
                <p style="font-size: 14px; line-height: 1.6;">Use o código abaixo para concluir seu acesso seguro à loja:</p>
                <div style="margin: 24px 0; padding: 16px; background: #FFFFFF; border: 1px solid #D5C8B4; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 8px; color: #B85D3B;">
                  ${code}
                </div>
                <p style="font-size: 12px; color: #4A4036;">Válido por 10 minutos. Se você não solicitou este código, ignore este e-mail.</p>
              </div>
            `,
          });
          emailSent = true;
        } catch (mailErr) {
          console.error("Erro ao enviar SMTP:", mailErr);
        }
      }

      return NextResponse.json({
        ok: true,
        message: emailSent
          ? "Código enviado para o seu e-mail."
          : "Código gerado (modo demonstração sem SMTP configurado).",
        devCode: emailSent ? undefined : code,
      });
    }

    if (action === "verify") {
      const code = String(body.code || "").trim();
      const user = await User.findOne({ email });

      if (!user || !user.otpCode || !user.otpExpiresAt) {
        return NextResponse.json({ error: "Solicite um novo código de verificação." }, { status: 400 });
      }

      if (new Date() > new Date(user.otpExpiresAt)) {
        return NextResponse.json({ error: "Código expirado. Solicite um novo." }, { status: 400 });
      }

      if (user.otpCode !== code) {
        return NextResponse.json({ error: "Código inválido. Confira os 6 dígitos." }, { status: 401 });
      }

      const role = isAdminEmail(email) ? "admin" : "customer";
      user.otpCode = undefined;
      user.otpExpiresAt = undefined;
      user.role = role;
      await user.save();

      const token = await signSessionToken({
        email,
        role,
        name: user.name || (role === "admin" ? "Administração ByFabia" : "Cliente ByFabia"),
      });

      const redirectTo = role === "admin" ? "/admin" : "/perfil";
      const response = NextResponse.json({
        ok: true,
        role,
        redirectTo,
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
    console.error("Erro na rota 2FA:", error);
    return NextResponse.json(
      { error: "Erro interno ao autenticar. Verifique a conexão com o MongoDB." },
      { status: 500 }
    );
  }
}
