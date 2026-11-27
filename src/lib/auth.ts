/**
 * Autenticação por sessão em cookie httpOnly assinado com HMAC-SHA256.
 */
import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { lerBanco, publico } from './db';
import { pode, type Acao } from './permissoes';
import type { UsuarioPublico } from './types';

export const COOKIE_SESSAO = 'es_sessao';
const DURACAO_MS = 12 * 3_600_000; // 12 horas
const DURACAO_LEMBRAR_MS = 30 * 86_400_000; // 30 dias com "Lembrar de mim"
const SEGREDO = process.env.SESSION_SECRET || 'estoque-simples-segredo-de-desenvolvimento';

const assinatura = (payload: string) => crypto.createHmac('sha256', SEGREDO).update(payload).digest('base64url');

export function criarToken(usuarioId: string, lembrar = false) {
  const payload = Buffer.from(JSON.stringify({ uid: usuarioId, exp: Date.now() + (lembrar ? DURACAO_LEMBRAR_MS : DURACAO_MS) })).toString('base64url');
  return `${payload}.${assinatura(payload)}`;
}

function lerToken(token: string | undefined): string | null {
  if (!token) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const esperado = assinatura(payload);
  if (esperado.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(esperado), Buffer.from(sig))) return null;
  try {
    const dados = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { uid: string; exp: number };
    return dados.exp > Date.now() ? dados.uid : null;
  } catch {
    return null;
  }
}

export const opcoesCookie = {
  httpOnly: true,
  sameSite: 'lax' as const,
  // Em produção com HTTPS, defina COOKIE_SEGURO=1 no .env para marcar o cookie como Secure.
  secure: process.env.COOKIE_SEGURO === '1',
  path: '/',
};

/** Com "Lembrar de mim" o cookie dura 30 dias; sem, some ao fechar o navegador. */
export const opcoesCookieSessao = (lembrar: boolean) => (lembrar ? { ...opcoesCookie, maxAge: DURACAO_LEMBRAR_MS / 1000 } : opcoesCookie);

/** Usuário logado (ativo) ou null. */
export async function usuarioAtual(): Promise<UsuarioPublico | null> {
  const uid = lerToken((await cookies()).get(COOKIE_SESSAO)?.value);
  if (!uid) return null;
  const banco = await lerBanco();
  const u = banco.usuarios.find((x) => x.id === uid && x.ativo);
  return u ? publico(u) : null;
}

/** Para páginas: redireciona ao login se não houver sessão. */
export async function exigirUsuario(): Promise<UsuarioPublico> {
  const u = await usuarioAtual();
  if (!u) redirect('/login');
  return u;
}

export class ErroApi extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Para rotas de API: exige sessão e, opcionalmente, uma permissão. */
export async function usuarioDaApi(acao?: Acao): Promise<UsuarioPublico> {
  const u = await usuarioAtual();
  if (!u) throw new ErroApi(401, 'Sessão expirada. Entre novamente.');
  if (acao && !pode(u.papel, acao)) throw new ErroApi(403, 'Seu perfil não tem permissão para esta ação.');
  return u;
}
