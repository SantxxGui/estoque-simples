import { DIA, inicioDoDia, normalizar } from './format';
import type { Movimentacao } from './types';

export type FiltroMov = { q?: string; tipo?: string; periodo?: string; usuario?: string; de?: number; ate?: number };

export const PERIODOS: [string, string][] = [['hoje', 'Hoje'], ['7', 'Últimos 7 dias'], ['30', 'Últimos 30 dias'], ['tudo', 'Todo o período']];

/** Converte "AAAA-MM-DD" no início desse dia em Brasília (ms). */
export function diaParaMs(v: string | null | undefined): number | undefined {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  const t = Date.parse(`${v}T00:00:00-03:00`);
  return Number.isFinite(t) ? t : undefined;
}

/** Filtra movimentações (mais recentes primeiro). Usado na tela e na exportação CSV. */
export function filtrarMovimentacoes(movs: Movimentacao[], f: FiltroMov, agora = Date.now()) {
  const hoje = inicioDoDia(agora);
  let l = [...movs].sort((a, b) => b.data - a.data);
  const per = f.periodo ?? '7';
  if (f.de !== undefined || f.ate !== undefined) {
    l = l.filter((m) => m.data >= (f.de ?? 0) && m.data < (f.ate ?? Infinity));
  } else if (per !== 'tudo') {
    const desde = per === 'hoje' ? hoje : hoje - (Number(per) - 1) * DIA;
    if (Number.isFinite(desde)) l = l.filter((m) => m.data >= desde);
  }
  if (f.tipo && f.tipo !== 'todas') l = l.filter((m) => m.tipo === f.tipo);
  if (f.usuario) l = l.filter((m) => m.usuarioId === f.usuario);
  const q = normalizar(f.q);
  if (q) l = l.filter((m) => normalizar(`${m.produtoNome} ${m.observacao} ${m.usuarioNome}`).includes(q));
  return l;
}
