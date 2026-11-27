import { corpo, ok, rota } from '@/lib/api';
import { usuarioDaApi } from '@/lib/auth';
import { lerBanco } from '@/lib/db';
import { criarProduto } from '@/lib/servicos';
import { esquemaNovoProduto } from '@/lib/validacao';

/** GET /api/produtos — lista todos os produtos. */
export const GET = rota(async () => {
  await usuarioDaApi();
  const banco = await lerBanco();
  return ok(banco.produtos.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')));
});

/** POST /api/produtos — cadastra um produto (com estoque inicial opcional). */
export const POST = rota(async (req: Request) => {
  const u = await usuarioDaApi('produto');
  const dados = esquemaNovoProduto.parse(await corpo(req));
  return ok(await criarProduto(dados, u), 201);
});
