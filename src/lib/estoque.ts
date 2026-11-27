/**
 * Regras de negócio do estoque. Funções puras: rodam no servidor e no navegador.
 */
import { DIA, inicioDoDia } from './format';
import type { Movimentacao, Produto, StatusEstoque } from './types';

/** Zerado: sem saldo. Baixo: no mínimo ou abaixo dele. */
export function statusDe(p: Pick<Produto, 'quantidade' | 'minimo'>): StatusEstoque {
  if (p.quantidade <= 0) return 'zerado';
  if (p.minimo > 0 && p.quantidade <= p.minimo) return 'baixo';
  return 'ok';
}

export const precisaRepor = (p: Produto) => statusDe(p) !== 'ok';

/** Saldo em relação ao mínimo (1 = exatamente no mínimo). */
export const razaoMinimo = (p: Produto) => (p.minimo > 0 ? p.quantidade / p.minimo : p.quantidade > 0 ? 99 : 0);

/** Quantidade sugerida para compra: leva o item ao dobro do mínimo. */
export const sugestaoCompra = (p: Produto) => Math.max(1, Math.ceil(p.minimo * 2 - p.quantidade));

export const valorEmEstoque = (p: Produto) => p.quantidade * p.custo;

export function listaDeCompras(produtos: Produto[]) {
  const itens = produtos
    .filter(precisaRepor)
    .sort((a, b) => razaoMinimo(a) - razaoMinimo(b))
    .map((p) => ({ produto: p, comprar: sugestaoCompra(p), subtotal: sugestaoCompra(p) * p.custo }));
  const porFornecedor = new Map<string, typeof itens>();
  for (const i of itens) {
    const f = i.produto.fornecedor || 'Sem fornecedor';
    porFornecedor.set(f, [...(porFornecedor.get(f) ?? []), i]);
  }
  const grupos = [...porFornecedor.entries()]
    .sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'))
    .map(([fornecedor, itens]) => ({ fornecedor, itens, total: itens.reduce((s, i) => s + i.subtotal, 0) }));
  return { itens, grupos, total: itens.reduce((s, i) => s + i.subtotal, 0) };
}

/** Consumo (saídas) por produto nos últimos `dias`, e quantos dias o saldo atual dura. */
export function cobertura(produtos: Produto[], movs: Movimentacao[], dias = 30, agora = Date.now()) {
  const desde = agora - dias * DIA;
  const consumo = new Map<string, number>();
  for (const m of movs) if (m.tipo === 'saida' && m.data >= desde) consumo.set(m.produtoId, (consumo.get(m.produtoId) ?? 0) + m.quantidade);
  return produtos
    .map((p) => {
      const saidas = consumo.get(p.id) ?? 0;
      const mediaDia = saidas / dias;
      return { produto: p, saidas, mediaDia, dias: mediaDia > 0 ? p.quantidade / mediaDia : Infinity };
    })
    .sort((a, b) => a.dias - b.dias || b.saidas - a.saidas);
}

/** Curva ABC pelo valor parado em estoque: A = primeiros 80%, B = próximos 15%, C = resto. */
export function curvaABC(produtos: Produto[]) {
  const linhas = produtos.map((p) => ({ produto: p, valor: valorEmEstoque(p) })).sort((a, b) => b.valor - a.valor);
  const total = linhas.reduce((s, l) => s + l.valor, 0) || 1;
  let acumulado = 0;
  const resultado = linhas.map((l) => {
    const antes = acumulado / total;
    acumulado += l.valor;
    const classe: 'A' | 'B' | 'C' = antes < 0.8 ? 'A' : antes < 0.95 ? 'B' : 'C';
    return { ...l, percentual: l.valor / total, acumulado: acumulado / total, classe };
  });
  const resumo = (['A', 'B', 'C'] as const).map((c) => {
    const ls = resultado.filter((l) => l.classe === c);
    return { classe: c, itens: ls.length, valor: ls.reduce((s, l) => s + l.valor, 0), percentual: ls.reduce((s, l) => s + l.valor, 0) / total };
  });
  return { linhas: resultado, resumo, total: linhas.reduce((s, l) => s + l.valor, 0) };
}

/** Contagem de entradas e saídas por dia (últimos `dias`, terminando hoje). */
export function movimentacoesPorDia(movs: Movimentacao[], dias = 14, agora = Date.now()) {
  const hoje = inicioDoDia(agora);
  return Array.from({ length: dias }, (_, i) => {
    const ini = hoje - (dias - 1 - i) * DIA;
    const fim = ini + DIA;
    const doDia = movs.filter((m) => m.data >= ini && m.data < fim);
    return {
      dia: ini,
      entradas: doDia.filter((m) => m.tipo === 'entrada').length,
      saidas: doDia.filter((m) => m.tipo === 'saida').length,
    };
  });
}

/** Itens mais retirados (soma das quantidades) nos últimos `dias`. */
export function maisRetirados(movs: Movimentacao[], dias = 30, agora = Date.now()) {
  const desde = agora - dias * DIA;
  const m = new Map<string, { produtoId: string; nome: string; unidade: string; quantidade: number }>();
  for (const x of movs) {
    if (x.tipo !== 'saida' || x.data < desde) continue;
    const o = m.get(x.produtoId) ?? { produtoId: x.produtoId, nome: x.produtoNome, unidade: x.unidade, quantidade: 0 };
    o.quantidade += x.quantidade;
    m.set(x.produtoId, o);
  }
  return [...m.values()].sort((a, b) => b.quantidade - a.quantidade);
}

/** Número de movimentações por pessoa, opcionalmente só de um tipo. */
export function porPessoa(movs: Movimentacao[], desde: number, tipo?: Movimentacao['tipo']) {
  const m = new Map<string, { usuarioId: string; nome: string; total: number }>();
  for (const x of movs) {
    if (x.data < desde || (tipo && x.tipo !== tipo)) continue;
    const o = m.get(x.usuarioId) ?? { usuarioId: x.usuarioId, nome: x.usuarioNome, total: 0 };
    o.total++;
    m.set(x.usuarioId, o);
  }
  return [...m.values()].sort((a, b) => b.total - a.total);
}

/** Gera o próximo código SKU livre para a categoria (ex.: ESC-009). */
export function proximoSku(categoria: string, produtos: Produto[]) {
  const pre = (categoria.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z]/g, '').slice(0, 3) || 'PRD').toUpperCase();
  const usados = new Set(produtos.map((p) => p.sku));
  let i = 1;
  while (usados.has(`${pre}-${String(i).padStart(3, '0')}`)) i++;
  return `${pre}-${String(i).padStart(3, '0')}`;
}

export const ROTULO_STATUS: Record<StatusEstoque, string> = { ok: 'Em estoque', baixo: 'Estoque baixo', zerado: 'Sem estoque' };
export const ROTULO_TIPO: Record<Movimentacao['tipo'], string> = { entrada: 'Entrada', saida: 'Saída', ajuste: 'Ajuste' };
export const UNIDADES = ['un', 'cx', 'pct', 'resma', 'rolo', 'par', 'bloco', 'L', 'kg', 'm'];
