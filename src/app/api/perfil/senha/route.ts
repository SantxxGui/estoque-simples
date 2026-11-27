import { corpo, ok, rota } from '@/lib/api';
import { ErroApi, usuarioDaApi } from '@/lib/auth';
import { transacao } from '@/lib/db';
import { conferirSenha, gerarHashSenha } from '@/lib/senha';
import { esquemaTrocaSenha } from '@/lib/validacao';

/** POST /api/perfil/senha — troca a própria senha. */
export const POST = rota(async (req: Request) => {
  const eu = await usuarioDaApi();
  const d = esquemaTrocaSenha.parse(await corpo(req));
  await transacao((banco) => {
    const u = banco.usuarios.find((x) => x.id === eu.id);
    if (!u || !conferirSenha(d.atual, u.senhaHash)) throw new ErroApi(422, 'A senha atual está incorreta.');
    u.senhaHash = gerarHashSenha(d.nova);
  });
  return ok({ ok: true });
});
