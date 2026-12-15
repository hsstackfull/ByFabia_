import { NextResponse } from 'next/server';
import { createHash, randomInt } from 'crypto';
import nodemailer from 'nodemailer';
import type { Model } from 'mongoose';
import { z } from 'zod';
import { createSession } from '@/lib/auth';
import { connectDB } from '@/lib/mongodb';
import UserModel from '@/models/User';

const User = UserModel as unknown as Model<any>;

const requestSchema = z.object({
  action: z.enum(['send_code', 'verify_code']),
  email: z.string().email(),
  code: z.string().optional(),
  lgpdAccepted: z.boolean().optional(),
});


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

async function persistOtp(email: string, codeHash: string, expiresAt: Date) {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_NOT_CONFIGURED');
  await connectDB();
  await User.findOneAndUpdate(
    { email },
    {
      $setOnInsert: { name: email.split('@')[0] || 'Cliente' },
      $set: {
        email,
        twoFactorCode: codeHash,
        twoFactorExpires: expiresAt,
        'lgpdConsent.accepted': true,
        'lgpdConsent.acceptedAt': new Date(),
      },
    },
    { upsert: true, new: true }
  ).exec();
}

async function consumeOtp(email: string, code?: string): Promise<boolean> {
  if (!code || !process.env.MONGODB_URI) return false;
  await connectDB();
  const codeHash = createHash('sha256').update(code).digest('hex');
  const result = await User.updateOne(
    { email, twoFactorCode: codeHash, twoFactorExpires: { $gte: new Date() } },
    { $unset: { twoFactorCode: '', twoFactorExpires: '' } }
  ).exec();
  return result.modifiedCount === 1;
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
    const adminEmails = (process.env.ADMIN_EMAIL || 'pd.hsantos24@gmail.com,pedrohenriquedossantos200410@gmail.com')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);

    if (action === 'send_code') {
      if (lgpdAccepted === false) {
        return NextResponse.json(
          { error: 'É necessário aceitar a Política de Privacidade (LGPD).' },
          { status: 400 }
        );
      }

      const generatedCode = randomInt(100000, 1000000).toString();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await persistOtp(normalizedEmail, createHash('sha256').update(generatedCode).digest('hex'), expiresAt);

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
        await User.updateOne({ email: normalizedEmail }, { $unset: { twoFactorCode: '', twoFactorExpires: '' } }).exec();
        return NextResponse.json({ error: 'Envio de e-mail não configurado. Tente novamente mais tarde.' }, { status: 503 });
      }

      return NextResponse.json({ message: 'Código de verificação enviado para o seu e-mail.' });
    }

    if (action === 'verify_code') {
      const isValid = await consumeOtp(normalizedEmail, code?.trim());
      if (!isValid) {
        return NextResponse.json({ error: 'Código inválido ou expirado.' }, { status: 401 });
      }

      const isAdmin = adminEmails.includes(normalizedEmail);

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