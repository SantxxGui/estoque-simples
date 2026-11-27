/**
 * Formatação compartilhada entre servidor e navegador.
 * Usa sempre o fuso de São Paulo para que o HTML do servidor e o do
 * navegador sejam idênticos (sem erro de hidratação).
 */
export const TZ = 'America/Sao_Paulo';
export const DIA = 86_400_000;
const OFFSET = 3 * 3_600_000; // Brasília (UTC−3, sem horário de verão)

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const num = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const hora = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const diaMes = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, day: '2-digit', month: '2-digit' });
const dataCompleta = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' });
const longo = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' });
const diaNum = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, day: 'numeric' });

export const dinheiro = (v: number) => brl.format(Number(v) || 0);
export const numero = (v: number) => num.format(Number(v) || 0);

/** Início do dia (00:00 em Brasília) do instante informado. */
export const inicioDoDia = (t: number) => Math.floor((t - OFFSET) / DIA) * DIA + OFFSET;

export const fmtHora = (t: number) => hora.format(t);
export const fmtDiaMesHora = (t: number) => `${diaMes.format(t)} ${hora.format(t)}`;
export const fmtData = (t: number) => dataCompleta.format(t);
export const fmtDiaLongo = (t: number) => longo.format(t);
export const fmtDiaNumero = (t: number) => diaNum.format(t);

/** "Hoje", "Ontem" ou "quarta-feira, 25 de novembro". */
export function fmtDiaRelativo(t: number, agora = Date.now()) {
  const a = inicioDoDia(agora);
  const d = inicioDoDia(t);
  if (d === a) return 'Hoje';
  if (d === a - DIA) return 'Ontem';
  const s = longo.format(t);
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Hora se for hoje; senão dia/mês e hora. */
export const fmtQuando = (t: number, agora = Date.now()) =>
  t >= inicioDoDia(agora) ? fmtHora(t) : fmtDiaMesHora(t);

export const primeiroNome = (s: string) => String(s || '—').trim().split(/\s+/)[0];
export const iniciais = (s: string) =>
  String(s || '?').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

/** Remove acentos e deixa minúsculo, para buscas. */
export const normalizar = (s: unknown) =>
  String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Converte "12,5" ou "12.5" em número. */
export function lerNumero(v: unknown): number {
  const x = parseFloat(String(v ?? '').trim().replace(',', '.'));
  return Number.isFinite(x) ? x : NaN;
}

export const arred = (x: number) => Math.round(x * 1000) / 1000;

export const plural = (n: number, um: string, varios: string) => `${numero(n)} ${n === 1 ? um : varios}`;
