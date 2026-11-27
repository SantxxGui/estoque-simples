import { rota } from '@/lib/api';
import { usuarioDaApi } from '@/lib/auth';
import { lerBanco } from '@/lib/db';
import { listaDeCompras } from '@/lib/estoque';
import { dinheiro, fmtData, numero } from '@/lib/format';

/** GET /api/relatorios/compras — lista de compras em texto, agrupada por fornecedor. */
export const GET = rota(async () => {
  await usuarioDaApi();
  const banco = await lerBanco();
  const { grupos, total } = listaDeCompras(banco.produtos);
  let t = `LISTA DE COMPRAS — ${banco.config.empresa}\nGerada em ${fmtData(Date.now())}\n`;
  for (const g of grupos) {
    t += `\n${g.fornecedor} (${dinheiro(g.total)})\n`;
    for (const i of g.itens) t += `- ${i.produto.nome}: ${numero(i.comprar)} ${i.produto.unidade} × ${dinheiro(i.produto.custo)} = ${dinheiro(i.subtotal)}\n`;
  }
  t += `\nTotal estimado: ${dinheiro(total)}\n`;
  return new Response(t, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Disposition': `attachment; filename="lista-de-compras-${new Date().toISOString().slice(0, 10)}.txt"`,
    },
  });
});
