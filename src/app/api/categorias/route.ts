import { corpo, ok, rota } from '@/lib/api';
import { ErroApi, usuarioDaApi } from '@/lib/auth';
import { transacao } from '@/lib/db';
import { normalizar } from '@/lib/format';
import { esquemaCategoria } from '@/lib/validacao';

/** POST /api/categorias — adiciona uma categoria. */
export const POST = rota(async (req: Request) => {
  await usuarioDaApi('categorias');
  const { nome } = esquemaCategoria.parse(await corpo(req));
  return ok(await transacao((banco) => {
    if (banco.config.categorias.some((c) => normalizar(c) === normalizar(nome))) throw new ErroApi(409, 'Essa categoria já existe.');
    banco.config.categorias.push(nome);
    return banco.config.categorias;
  }), 201);
});

/** DELETE /api/categorias?nome=X — remove uma categoria sem produtos. */
export const DELETE = rota(async (req: Request) => {
  await usuarioDaApi('categorias');
  const nome = new URL(req.url).searchParams.get('nome') ?? '';
  return ok(await transacao((banco) => {
    if (banco.produtos.some((p) => p.categoria === nome)) throw new ErroApi(409, 'Há produtos nessa categoria.');
    banco.config.categorias = banco.config.categorias.filter((c) => c !== nome);
    return banco.config.categorias;
  }));
});
