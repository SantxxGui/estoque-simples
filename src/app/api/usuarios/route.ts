import { corpo, ok, rota } from '@/lib/api';
import { ErroApi, usuarioDaApi } from '@/lib/auth';
import { lerBanco, novoId, publico, transacao } from '@/lib/db';
import { gerarHashSenha } from '@/lib/senha';
import { esquemaUsuario } from '@/lib/validacao';

export const GET = rota(async () => {
  await usuarioDaApi();
  const banco = await lerBanco();
  return ok(banco.usuarios.map(publico));
});

/** POST /api/usuarios — admin cadastra uma pessoa na equipe. */
export const POST = rota(async (req: Request) => {
  await usuarioDaApi('equipe');
  const d = esquemaUsuario.parse(await corpo(req));
  const novo = await transacao((banco) => {
    if (banco.usuarios.some((u) => u.email.toLowerCase() === d.email)) throw new ErroApi(409, 'Já existe alguém com esse e-mail.');
    const u = {
      id: novoId('u'), nome: d.nome, email: d.email, cargo: d.cargo, papel: d.papel, ativo: true,
      cor: banco.usuarios.length % 6, senhaHash: gerarHashSenha(d.senha), criadoEm: Date.now(),
    };
    banco.usuarios.push(u);
    return publico(u);
  });
  return ok(novo, 201);
});
