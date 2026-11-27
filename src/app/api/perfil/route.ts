import { corpo, ok, rota } from '@/lib/api';
import { ErroApi, usuarioDaApi } from '@/lib/auth';
import { publico, transacao } from '@/lib/db';
import { esquemaPerfil } from '@/lib/validacao';

/** PATCH /api/perfil — a própria pessoa muda nome e cargo. */
export const PATCH = rota(async (req: Request) => {
  const eu = await usuarioDaApi();
  const d = esquemaPerfil.parse(await corpo(req));
  return ok(await transacao((banco) => {
    const u = banco.usuarios.find((x) => x.id === eu.id);
    if (!u) throw new ErroApi(404, 'Usuário não encontrado.');
    u.nome = d.nome;
    u.cargo = d.cargo;
    return publico(u);
  }));
});
