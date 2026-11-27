import { rota } from '@/lib/api';
import { usuarioDaApi } from '@/lib/auth';
import { lerBanco, publico } from '@/lib/db';

/** GET /api/backup — baixa todos os dados em JSON (sem as senhas). */
export const GET = rota(async () => {
  await usuarioDaApi('admin');
  const b = await lerBanco();
  const dados = { ...b, usuarios: b.usuarios.map(publico), exportadoEm: new Date().toISOString() };
  return new Response(JSON.stringify(dados, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="estoque-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
});
