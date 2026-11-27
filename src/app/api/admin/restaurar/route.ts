import { ok, rota } from '@/lib/api';
import { usuarioDaApi } from '@/lib/auth';
import { restaurarExemplo } from '@/lib/db';

/** POST /api/admin/restaurar — volta o banco para os dados de exemplo. */
export const POST = rota(async () => {
  await usuarioDaApi('admin');
  await restaurarExemplo();
  return ok({ ok: true });
});
