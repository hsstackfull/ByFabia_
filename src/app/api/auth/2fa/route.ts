import { NextResponse } from 'next/server';
import { createHash, randomInt, timingSafeEqual } from 'crypto';
import nodemailer from 'nodemailer';
import type { Model } from 'mongoose';
import { z } from 'zod';
import { createSession } from '@/lib/auth';
import { readJsonBody } from '@/lib/request-body';
import { connectDB } from '@/lib/mongodb';
import UserModel from '@/models/User';

const User = UserModel as unknown as Model<any>;
const requestSchema = z.object({
  action: z.enum(['send_code', 'verify_code']),
  email: z.string().email().max(254),
  code: z.string().regex(/^\d{6}$/).optional(),
  lgpdAccepted: z.boolean().optional(),
});

function createMailTransport() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const port = Number(process.env.SMTP_PORT || 465);
  if (!host || !user || !pass || !Number.isInteger(port) || port < 1 || port > 65535) return null;
  return nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } });
}

async function persistOtp(email: string, codeHash: string, expiresAt: Date) {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_NOT_CONFIGURED');
  await connectDB();

  // Enforce the per-account cooldown atomically. A concurrent request that loses
  // the race hits the unique email index; that is a normal rate-limit outcome.
  const now = new Date();
  const cutoff = new Date(now.getTime() - 60_000);
  try {
    const saved = await User.findOneAndUpdate(
      {
        email,
        $or: [
          { twoFactorLastSentAt: { $exists: false } },
          { twoFactorLastSentAt: { $lte: cutoff } },
        ],
      },
      {
        $setOnInsert: {
          name: email.split('@')[0] || 'Cliente',
          role: 'customer',
          authProvider: 'email',
        },
        $set: {
          email,
          twoFactorCode: codeHash,
          twoFactorExpires: expiresAt,
          twoFactorAttempts: 0,
          twoFactorLastSentAt: now,
          'lgpdConsent.accepted': true,
          'lgpdConsent.acceptedAt': now,
        },
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    ).exec();
    return Boolean(saved);
  } catch (error) {
    // A duplicate-key error means an account exists but another request has
    // already reserved the cooldown window.
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000) return false;
    throw error;
  }
}

async function consumeOtp(email: string, code?: string) {
  if (!code || !process.env.MONGODB_URI) return null;
  await connectDB();
  const user = await User.findOne({ email })
    .select('+twoFactorCode +twoFactorExpires +twoFactorAttempts').exec();
  if (!user || !user.twoFactorCode || !user.twoFactorExpires ||
      user.twoFactorExpires.getTime() < Date.now() || (user.twoFactorAttempts || 0) >= 5) return null;

  const supplied = Buffer.from(createHash('sha256').update(code).digest('hex'), 'hex');
  const stored = Buffer.from(user.twoFactorCode, 'hex');
  const matches = supplied.length === stored.length && timingSafeEqual(supplied, stored);
  if (!matches) {
    await User.updateOne(
      { _id: user._id, twoFactorExpires: { $gte: new Date() }, twoFactorAttempts: { $lt: 5 } },
      { $inc: { twoFactorAttempts: 1 } }
    ).exec();
    return null;
  }

  const consumed = await User.updateOne(
    { _id: user._id, twoFactorCode: user.twoFactorCode,
      twoFactorExpires: { $gte: new Date() }, twoFactorAttempts: { $lt: 5 } },
    { $unset: { twoFactorCode: '', twoFactorExpires: '' }, $set: { twoFactorAttempts: 0 } }
  ).exec();
  return consumed.modifiedCount === 1 ? user : null;
}

export async function POST(req: Request) {
  try {
    const body = await readJsonBody(req, 4 * 1024);
    if (!body.ok) return NextResponse.json({ error: body.reason === 'too_large' ? 'Solicitação muito grande.' : 'JSON inválido.' }, { status: body.reason === 'too_large' ? 413 : 400 });
    const parsed = requestSchema.safeParse(body.value);
    if (!parsed.success) return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });

    const { action, code, lgpdAccepted } = parsed.data;
    const normalizedEmail = parsed.data.email.toLowerCase().trim();
    const adminEmails = (process.env.ADMIN_EMAIL || '')
      .split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);

    if (action === 'send_code') {
      if (lgpdAccepted !== true) {
        return NextResponse.json({ error: 'É necessário aceitar a Política de Privacidade (LGPD).' }, { status: 400 });
      }
      const generatedCode = randomInt(100000, 1000000).toString();
      const transporter = createMailTransport();
      if (!transporter) return NextResponse.json({ error: 'Envio de e-mail indisponível.' }, { status: 503 });

      const saved = await persistOtp(normalizedEmail,
        createHash('sha256').update(generatedCode).digest('hex'),
        new Date(Date.now() + 10 * 60 * 1000));
      if (!saved) return NextResponse.json({ error: 'Aguarde 60 segundos antes de solicitar outro código.' }, { status: 429 });

      try {
        await transporter.sendMail({
          from: process.env.SMTP_FROM || process.env.SMTP_USER,
          to: normalizedEmail,
          subject: 'Seu código de acesso BYFABIA',
          text: `Seu código de verificação BYFABIA é: ${generatedCode}. Ele expira em 10 minutos.`,
          html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px"><h2>BYFABIA — Código de confirmação</h2><p>Use este código para concluir seu acesso. Ele expira em 10 minutos.</p><p style="font-size:28px;letter-spacing:8px;font-weight:bold">${generatedCode}</p><p>Se não solicitou este código, ignore esta mensagem.</p></div>`,
        });
      } catch (error) {
        await User.updateOne({ email: normalizedEmail }, { $unset: { twoFactorCode: '', twoFactorExpires: '' } }).exec();
        throw error;
      }
      return NextResponse.json({ message: 'Código de verificação enviado para o seu e-mail.' });
    }

    const user = await consumeOtp(normalizedEmail, code);
    if (!user?._id) return NextResponse.json({ error: 'Código inválido, expirado ou limite de tentativas atingido.' }, { status: 401 });

    const isAdmin = user.role === 'admin' && adminEmails.includes(normalizedEmail);
    await createSession({
      userId: String(user._id),
      email: normalizedEmail,
      role: isAdmin ? 'admin' : 'customer',
      name: user.name || normalizedEmail.split('@')[0],
    });
    return NextResponse.json({ success: true, role: isAdmin ? 'admin' : 'customer',
      redirectTo: isAdmin ? '/admin' : '/perfil' });
  } catch (err) {
    console.error('[2FA BYFABIA] Falha no fluxo de autenticação:', err instanceof Error ? err.name : 'unknown');
    return NextResponse.json({ error: 'Erro interno de autenticação. Tente novamente mais tarde.' }, { status: 500 });
  }
}
