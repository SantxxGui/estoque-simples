import { NextResponse } from 'next/server';
import { corpo, rota } from '@/lib/api';
import { COOKIE_SESSAO, criarToken, ErroApi, opcoesCookieSessao } from '@/lib/auth';
import { lerBanco, publico } from '@/lib/db';
import { conferirSenha } from '@/lib/senha';
import { esquemaLogin } from '@/lib/validacao';

export const POST = rota(async (req: Request) => {
  const { email, senha, lembrar } = esquemaLogin.parse(await corpo(req));
  const banco = await lerBanco();
  const u = banco.usuarios.find((x) => x.email.toLowerCase() === email);
  if (!u || !conferirSenha(senha, u.senhaHash)) throw new ErroApi(401, 'E-mail ou senha incorretos.');
  if (!u.ativo) throw new ErroApi(403, 'Este usuário está desativado. Fale com o administrador.');
  const res = NextResponse.json({ usuario: publico(u) });
  res.cookies.set(COOKIE_SESSAO, criarToken(u.id, lembrar), opcoesCookieSessao(lembrar));
  return res;
});
