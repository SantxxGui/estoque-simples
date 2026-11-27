import { corpo, ok, rota } from '@/lib/api';
import { ErroApi, usuarioDaApi } from '@/lib/auth';
import { publico, transacao } from '@/lib/db';
import { gerarHashSenha } from '@/lib/senha';
import { esquemaEdicaoUsuario } from '@/lib/validacao';

/** PATCH /api/usuarios/:id — admin muda perfil, ativa/desativa ou redefine a senha. */
export const PATCH = rota(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const eu = await usuarioDaApi('equipe');
  const { id } = await params;
  const d = esquemaEdicaoUsuario.parse(await corpo(req));
  return ok(await transacao((banco) => {
    const u = banco.usuarios.find((x) => x.id === id);
    if (!u) throw new ErroApi(404, 'Usuário não encontrado.');
    if (u.id === eu.id && (d.ativo === false || (d.papel && d.papel !== 'admin'))) {
      throw new ErroApi(422, 'Você não pode desativar ou rebaixar a própria conta.');
    }
    const admins = banco.usuarios.filter((x) => x.papel === 'admin' && x.ativo && x.id !== u.id).length;
    if (u.papel === 'admin' && admins === 0 && ((d.papel && d.papel !== 'admin') || d.ativo === false)) {
      throw new ErroApi(422, 'A equipe precisa de pelo menos um administrador ativo.');
    }
    if (d.papel) u.papel = d.papel;
    if (typeof d.ativo === 'boolean') u.ativo = d.ativo;
    if (d.novaSenha) u.senhaHash = gerarHashSenha(d.novaSenha);
    return publico(u);
  }));
});
