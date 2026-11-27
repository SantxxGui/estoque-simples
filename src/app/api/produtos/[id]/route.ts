import { corpo, ok, rota } from '@/lib/api';
import { ErroApi, usuarioDaApi } from '@/lib/auth';
import { lerBanco } from '@/lib/db';
import { editarProduto, excluirProduto } from '@/lib/servicos';
import { esquemaProduto } from '@/lib/validacao';

type Ctx = { params: Promise<{ id: string }> };

export const GET = rota(async (_req: Request, { params }: Ctx) => {
  await usuarioDaApi();
  const { id } = await params;
  const banco = await lerBanco();
  const produto = banco.produtos.find((p) => p.id === id);
  if (!produto) throw new ErroApi(404, 'Produto não encontrado.');
  const movimentacoes = banco.movimentacoes.filter((m) => m.produtoId === id).sort((a, b) => b.data - a.data);
  return ok({ produto, movimentacoes });
});

export const PATCH = rota(async (req: Request, { params }: Ctx) => {
  await usuarioDaApi('produto');
  const { id } = await params;
  return ok(await editarProduto(id, esquemaProduto.parse(await corpo(req))));
});

export const DELETE = rota(async (_req: Request, { params }: Ctx) => {
  await usuarioDaApi('excluir');
  const { id } = await params;
  return ok(await excluirProduto(id));
});
