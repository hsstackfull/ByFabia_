import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const secretKey = process.env.JWT_SECRET || 'fallback-dev-only-change-in-production';
const key = new TextEncoder().encode(secretKey);

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get('byfabia_session')?.value;

  let session: any = null;
  if (token) {
    try {
      const verified = await jwtVerify(token, key);
      session = verified.payload;
    } catch {
      session = null;
    }
  }

  // Bloqueia rota /admin para não-administradores
  if (pathname.startsWith('/admin')) {
    if (!session || session.role !== 'admin') {
      return NextResponse.redirect(new URL('/login', req.url));
    }
  }

  // Bloqueia rota /perfil para visitantes não autenticados
  if (pathname.startsWith('/perfil')) {
    if (!session) {
      return NextResponse.redirect(new URL('/login', req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/perfil/:path*'],
};
