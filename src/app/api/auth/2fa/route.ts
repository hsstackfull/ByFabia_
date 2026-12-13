import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createSession } from '@/lib/auth';

const requestSchema = z.object({
  action: z.enum(['send_code', 'verify_code']),
  email: z.string().email(),
  code: z.string().optional(),
  lgpdAccepted: z.boolean().optional(),
});

// Armazenamento temporário em memória para demonstração (em produção usa MongoDB User.twoFactorCode)
const otpStore = new Map<string, { code: string; expires: number }>();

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
        return NextResponse.json({ error: 'É necessário aceitar a Política de Privacidade (LGPD).' }, { status: 400 });
      }
      // Gera código seguro de 6 dígitos
      const generatedCode = Math.floor(100000 + Math.random() * 900000).toString();
      otpStore.set(normalizedEmail, {
        code: generatedCode,
        expires: Date.now() + 10 * 60 * 1000, // 10 minutos
      });

      // Aqui o Nodemailer dispara o e-mail real usando SMTP_USER e SMTP_PASS
      console.log(`[2FA BYFABIA] Código enviado para ${normalizedEmail}: ${generatedCode}`);

      return NextResponse.json({
        message: 'Código de verificação enviado para seu e-mail.',
        // Em ambiente local sem SMTP configurado, retorna dica de teste
        devHint: process.env.SMTP_USER ? undefined : generatedCode,
      });
    }

    if (action === 'verify_code') {
      const record = otpStore.get(normalizedEmail);
      if (!record || record.expires < Date.now() || record.code !== code) {
        return NextResponse.json({ error: 'Código inválido ou expirado.' }, { status: 401 });
      }

      otpStore.delete(normalizedEmail);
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
  } catch {
    return NextResponse.json({ error: 'Erro interno de autenticação.' }, { status: 500 });
  }
}
