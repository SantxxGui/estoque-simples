import { ok, rota } from '@/lib/api';
import { usuarioDaApi } from '@/lib/auth';
import { desfazerMovimentacao } from '@/lib/servicos';

/** DELETE /api/movimentacoes/:id — desfaz a última movimentação do item. */
export const DELETE = rota(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await usuarioDaApi();
  const { id } = await params;
  return ok(await desfazerMovimentacao(id, u));
});
