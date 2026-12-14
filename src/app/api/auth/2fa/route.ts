import { createHash, randomInt, timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import type { Model } from 'mongoose';
import { z } from 'zod';
import { createSession } from '@/lib/auth';
import { connectDB } from '@/lib/mongodb';
import UserModel from '@/models/User';

const User = UserModel as unknown as Model<any>;

const requestSchema = z.object({
  action: z.enum(['send_code', 'verify_code']),
  email: z.string().email().max(254),
  code: z.string().regex(/^\d{6}$/).optional(),
  lgpdAccepted: z.boolean().optional(),
});

const OTP_TTL_MS = 10 * 60 * 1000;
const SEND_COOLDOWN_MS = 60 * 1000;
const SEND_WINDOW_MS = 60 * 60 * 1000;
const MAX_SENDS_PER_WINDOW = 5;
const MAX_VERIFY_ATTEMPTS = 5;

function hashCode(email: string, code: string): string {
  const pepper = process.env.JWT_SECRET;
  if (!pepper || new TextEncoder().encode(pepper).length < 32) {
    throw new Error('JWT_SECRET ausente ou fraco.');
  }
  return createHash('sha256').update(pepper).update(':').update(email).update(':').update(code).digest('hex');
}

function safeHashEqual(expected: string, actual: string): boolean {
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(actual, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

function createMailTransport() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const port = Number(process.env.SMTP_PORT || 465);
  if (!host || !user || !pass || !Number.isInteger(port) || port < 1 || port > 65535) return null;
  return nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } });
}

function configuredAdminEmails(): string[] {
  return (process.env.ADMIN_EMAIL || '')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

export async function POST(req: Request) {
  try {
    const parsed = requestSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });

    const { action, code, lgpdAccepted } = parsed.data;
    const email = parsed.data.email.toLowerCase().trim();

    await connectDB();
    if (!process.env.MONGODB_URI) {
      return NextResponse.json({ error: 'Autenticação temporariamente indisponível.' }, { status: 503 });
    }

    if (action === 'send_code') {
      if (lgpdAccepted === false) {
        return NextResponse.json({ error: 'É necessário aceitar a Política de Privacidade.' }, { status: 400 });
      }

      const transporter = createMailTransport();
      const fromAddress = process.env.SMTP_FROM;
      if (!transporter || !fromAddress) {
        return NextResponse.json({ error: 'Envio de e-mail temporariamente indisponível.' }, { status: 503 });
      }

      const now = new Date();
      let user = await User.findOne({ email }).select('+twoFactorSentAt +twoFactorWindowStartedAt +twoFactorWindowCount');
      if (user?.twoFactorSentAt && now.getTime() - new Date(user.twoFactorSentAt).getTime() < SEND_COOLDOWN_MS) {
        return NextResponse.json({ error: 'Aguarde antes de solicitar outro código.' }, { status: 429 });
      }

      const windowStarted = user?.twoFactorWindowStartedAt ? new Date(user.twoFactorWindowStartedAt) : null;
      const withinWindow = !!windowStarted && now.getTime() - windowStarted.getTime() < SEND_WINDOW_MS;
      const sendCount = withinWindow ? Number(user?.twoFactorWindowCount || 0) : 0;
      if (sendCount >= MAX_SENDS_PER_WINDOW) {
        return NextResponse.json({ error: 'Limite de solicitações atingido. Tente novamente mais tarde.' }, { status: 429 });
      }

      const generatedCode = randomInt(100000, 1000000).toString();
      const expiresAt = new Date(now.getTime() + OTP_TTL_MS);

      await transporter.sendMail({
        from: fromAddress,
        to: email,
        subject: 'Seu código de acesso BYFABIA',
        text: `Seu código de verificação BYFABIA é: ${generatedCode}. Ele expira em 10 minutos.`,
        html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px"><h2>BYFABIA — Código de confirmação</h2><p>Use este código para concluir seu acesso. Ele expira em 10 minutos.</p><p style="font-size:28px;letter-spacing:8px;font-weight:bold">${generatedCode}</p><p>Se não solicitou este código, ignore esta mensagem.</p></div>`,
      });

      if (!user) {
        user = await User.create({ email, name: email.split('@')[0] || 'Cliente', authProvider: 'email' });
      }
      user.twoFactorCodeHash = hashCode(email, generatedCode);
      user.twoFactorExpires = expiresAt;
      user.twoFactorAttempts = 0;
      user.twoFactorSentAt = now;
      user.twoFactorWindowStartedAt = withinWindow ? windowStarted : now;
      user.twoFactorWindowCount = sendCount + 1;
      if (lgpdAccepted === true) {
        user.lgpdConsent = { accepted: true, acceptedAt: now };
      }
      await user.save();

      return NextResponse.json({ message: 'Se o endereço estiver habilitado, o código será enviado.' });
    }

    if (!code) return NextResponse.json({ error: 'Código inválido ou expirado.' }, { status: 400 });

    const user = await User.findOne({ email }).select('+twoFactorCodeHash +twoFactorExpires +twoFactorAttempts');
    if (
      !user ||
      !user.twoFactorCodeHash ||
      !user.twoFactorExpires ||
      new Date(user.twoFactorExpires).getTime() < Date.now() ||
      Number(user.twoFactorAttempts || 0) >= MAX_VERIFY_ATTEMPTS
    ) {
      return NextResponse.json({ error: 'Código inválido ou expirado.' }, { status: 401 });
    }

    const expected = hashCode(email, code);
    if (!safeHashEqual(user.twoFactorCodeHash, expected)) {
      user.twoFactorAttempts = Number(user.twoFactorAttempts || 0) + 1;
      if (user.twoFactorAttempts >= MAX_VERIFY_ATTEMPTS) {
        user.twoFactorCodeHash = undefined;
        user.twoFactorExpires = undefined;
      }
      await user.save();
      return NextResponse.json({ error: 'Código inválido ou expirado.' }, { status: 401 });
    }

    const adminEmails = configuredAdminEmails();
    const isAdmin = adminEmails.includes(email) || user.role === 'admin';
    user.twoFactorCodeHash = undefined;
    user.twoFactorExpires = undefined;
    user.twoFactorAttempts = 0;
    await user.save();

    await createSession({
      userId: String(user._id),
      email,
      role: isAdmin ? 'admin' : 'customer',
      name: user.name || email.split('@')[0],
    });

    return NextResponse.json({
      success: true,
      role: isAdmin ? 'admin' : 'customer',
      redirectTo: isAdmin ? '/admin' : '/perfil',
    });
  } catch {
    return NextResponse.json({ error: 'Erro interno de autenticação. Tente novamente mais tarde.' }, { status: 500 });
  }
}
