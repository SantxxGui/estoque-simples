import { NextResponse, type NextRequest } from 'next/server';

/**
 * Barra o acesso sem sessão. A assinatura do cookie é conferida no servidor
 * (src/lib/auth.ts) em cada página e rota de API.
 */
export function middleware(req: NextRequest) {
  const temSessao = Boolean(req.cookies.get('es_sessao')?.value);
  const { pathname } = req.nextUrl;
  if (temSessao) return NextResponse.next();
  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ erro: 'Sessão expirada. Entre novamente.' }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = '/login';
  url.search = pathname && pathname !== '/' ? `?voltar=${encodeURIComponent(pathname)}` : '';
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/((?!login|api/auth|_next/static|_next/image|favicon.ico|icon.svg).*)'],
};
