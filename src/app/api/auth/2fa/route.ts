import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import { createSession } from '@/lib/auth';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';

const requestSchema = z.object({
  action: z.enum(['send_code', 'verify_code']),
  email: z.string().email(),
  code: z.string().optional(),
  lgpdAccepted: z.boolean().optional(),
});

// Apoio em memória caso o MongoDB não esteja configurado
const otpStore = new Map<string, { code: string; expires: number }>();

function createMailTransport() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const port = Number(process.env.SMTP_PORT || 465);

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

async function persistOtp(email: string, code: string, expiresAt: Date) {
  otpStore.set(email, { code, expires: expiresAt.getTime() });

  if (!process.env.MONGODB_URI) return;

  try {
    await connectDB();
    await User.findOneAndUpdate(
      { email },
      {
        $set: {
          email,
          twoFactorCode: code,
          twoFactorExpires: expiresAt,
          lgpdAccepted: true,
          lgpdAcceptedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );
  } catch (err) {
    console.error('[2FA BYFABIA] Aviso ao persistir OTP no MongoDB:', err);
  }
}

async function consumeOtp(email: string, code?: string): Promise<boolean> {
  if (!code) return false;
  const now = Date.now();

  if (process.env.MONGODB_URI) {
    try {
      await connectDB();
      const user = await User.findOne({ email });
      if (
        user?.twoFactorCode === code &&
        user?.twoFactorExpires &&
        new Date(user.twoFactorExpires).getTime() >= now
      ) {
        await User.updateOne(
          { email },
          { $unset: { twoFactorCode: '', twoFactorExpires: '' } }
        );
        otpStore.delete(email);
        return true;
      }
    } catch (err) {
      console.error('[2FA BYFABIA] Aviso ao consultar OTP no MongoDB:', err);
    }
  }

  const mem = otpStore.get(email);
  if (!mem || mem.expires < now || mem.code !== code) {
    return false;
  }
  otpStore.delete(email);
  return true;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
    }

    const { action, email, code, lgpdAccepted } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();
    const adminEmail = (process.env.ADMIN_EMAIL || 'pd.hsantos24@gmail.com').toLowerCase();

    if (action === 'send_code') {
      if (lgpdAccepted === false) {
        return NextResponse.json(
          { error: 'É necessário aceitar a Política de Privacidade (LGPD).' },
          { status: 400 }
        );
      }

      const generatedCode = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutos

      await persistOtp(normalizedEmail, generatedCode, expiresAt);

      const transporter = createMailTransport();
      const fromAddress =
        process.env.SMTP_FROM || process.env.SMTP_USER || 'BYFABIA <onboarding@resend.dev>';

      if (transporter) {
        await transporter.sendMail({
          from: fromAddress,
          to: normalizedEmail,
          subject: `${generatedCode} — Seu código de acesso BYFABIA`,
          text: `Seu código de verificação BYFABIA é: ${generatedCode}. Ele expira em 10 minutos.`,
          html: `
            <div style="font-family: Georgia, serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #141413; color: #ffffff;">
              <p style="letter-spacing: 0.25em; font-size: 12px; text-transform: uppercase; color: #cccccc;">BYFABIA ATELIÊ</p>
              <h2 style="margin: 12px 0; font-weight: normal;">Código de confirmação</h2>
              <p style="font-size: 14px; color: #dddddd;">Use o código abaixo para concluir o seu acesso (válido por 10 minutos):</p>
              <div style="margin: 20px 0; padding: 16px; text-align: center; font-size: 28px; letter-spacing: 0.35em; background: #000000; border: 1px solid #ffffff;">
                ${generatedCode}
              </div>
              <p style="font-size: 12px; color: #999999;">Se não solicitou este código, ignore esta mensagem.</p>
            </div>
          `,
        });
      } else {
        console.log(`[2FA BYFABIA] Código gerado para ${normalizedEmail}: ${generatedCode}`);
      }

      return NextResponse.json({
        message: transporter
          ? 'Código de verificação enviado para o seu e-mail.'
          : 'Código gerado em modo de teste.',
        devHint: transporter ? undefined : generatedCode,
      });
    }

    if (action === 'verify_code') {
      const isValid = await consumeOtp(normalizedEmail, code?.trim());
      if (!isValid) {
        return NextResponse.json({ error: 'Código inválido ou expirado.' }, { status: 401 });
      }

      const isAdmin = normalizedEmail === adminEmail;

      await createSession({
        userId: isAdmin ? 'admin-master' : `usr-${Date.now()}`,
        email: normalizedEmail,
        role: isAdmin ? 'admin' : 'customer',
        name: isAdmin ? 'Fabia Admin' : normalizedEmail.split('@')[0],
      });

      return NextResponse.json({
        success: true,
        role: isAdmin ? 'admin' : 'customer',
        redirectTo: isAdmin ? '/admin' : '/perfil',
      });
    }

    return NextResponse.json({ error: 'Ação não suportada.' }, { status: 400 });
  } catch (err: any) {
    console.error('[2FA BYFABIA] Erro no envio/validação:', err);
    return NextResponse.json(
      { error: 'Erro interno de autenticação. Verifique as configurações SMTP.' },
      { status: 500 }
    );
  }
}
```[cite: 5]

### O que conferir no seu `src/models/User.ts`

Para o `persistOtp` gravar no MongoDB sem descartar campos, certifique-se de que o `UserSchema` contém `twoFactorCode` (`String`), `twoFactorExpires` (`Date`), `lgpdAccepted` (`Boolean`) e `lgpdAcceptedAt` (`Date`). Se quiser, pode mandar o `src/models/User.ts` a seguir ou já passar para o próximo arquivo!