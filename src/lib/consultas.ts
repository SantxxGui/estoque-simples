import { DIA, inicioDoDia, normalizar } from './format';
import type { Movimentacao } from './types';

export type FiltroMov = { q?: string; tipo?: string; periodo?: string; usuario?: string };

export const PERIODOS: [string, string][] = [['hoje', 'Hoje'], ['7', 'Últimos 7 dias'], ['30', 'Últimos 30 dias'], ['tudo', 'Todo o período']];

/** Filtra movimentações (mais recentes primeiro). Usado na tela e na exportação CSV. */
export function filtrarMovimentacoes(movs: Movimentacao[], f: FiltroMov, agora = Date.now()) {
  const hoje = inicioDoDia(agora);
  let l = [...movs].sort((a, b) => b.data - a.data);
  const per = f.periodo ?? '7';
  if (per !== 'tudo') {
    const desde = per === 'hoje' ? hoje : hoje - (Number(per) - 1) * DIA;
    if (Number.isFinite(desde)) l = l.filter((m) => m.data >= desde);
  }
  if (f.tipo && f.tipo !== 'todas') l = l.filter((m) => m.tipo === f.tipo);
  if (f.usuario) l = l.filter((m) => m.usuarioId === f.usuario);
  const q = normalizar(f.q);
  if (q) l = l.filter((m) => normalizar(`${m.produtoNome} ${m.observacao} ${m.usuarioNome}`).includes(q));
  return l;
}
