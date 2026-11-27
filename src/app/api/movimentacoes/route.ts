import { corpo, ok, rota } from '@/lib/api';
import { usuarioDaApi } from '@/lib/auth';
import { diaParaMs, filtrarMovimentacoes } from '@/lib/consultas';
import { lerBanco } from '@/lib/db';
import { ROTULO_TIPO } from '@/lib/estoque';
import { DIA, fmtData, fmtHora } from '@/lib/format';
import { registrarMovimentacao } from '@/lib/servicos';
import { esquemaMovimentacao } from '@/lib/validacao';

/** GET /api/movimentacoes?periodo=7&tipo=saida&usuario=u1&q=papel&de=2026-11-01&ate=2026-11-30&formato=csv */
export const GET = rota(async (req: Request) => {
  await usuarioDaApi();
  const sp = new URL(req.url).searchParams;
  const banco = await lerBanco();
  const lista = filtrarMovimentacoes(banco.movimentacoes, {
    q: sp.get('q') ?? '', tipo: sp.get('tipo') ?? 'todas', periodo: sp.get('periodo') ?? 'tudo', usuario: sp.get('usuario') ?? '',
    de: diaParaMs(sp.get('de')), ate: ((t) => (t === undefined ? undefined : t + DIA))(diaParaMs(sp.get('ate'))),
  });
  if (sp.get('formato') !== 'csv') return ok(lista);
  const c = (v: unknown) => { const s = String(v ?? ''); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const dec = (n: number) => String(n).replace('.', ',');
  const linhas = [
    ['Data', 'Hora', 'Tipo', 'Produto', 'Quantidade', 'Unidade', 'Saldo após', 'Responsável', 'Observação'].join(';'),
    ...lista.map((m) => [fmtData(m.data), fmtHora(m.data), ROTULO_TIPO[m.tipo], m.produtoNome, dec(m.delta), m.unidade, dec(m.saldo), m.usuarioNome, m.observacao].map(c).join(';')),
  ];
  return new Response('﻿' + linhas.join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="movimentacoes-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
});

/** POST /api/movimentacoes — registra entrada, saída ou ajuste. */
export const POST = rota(async (req: Request) => {
  const dados = esquemaMovimentacao.parse(await corpo(req));
  const u = await usuarioDaApi(dados.tipo);
  return ok(await registrarMovimentacao(dados, u), 201);
});
