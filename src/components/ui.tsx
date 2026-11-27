/**
 * Componentes visuais simples, sem estado. Funcionam em Server e Client Components.
 */
import type { ReactNode } from 'react';
import { ROTULO_STATUS, ROTULO_TIPO, statusDe } from '@/lib/estoque';
import { iniciais, numero } from '@/lib/format';
import type { Produto, TipoMovimentacao } from '@/lib/types';

const PATHS = {
  painel: <path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z" />,
  produtos: <><path d="M3 7.5 12 3l9 4.5-9 4.5-9-4.5z" /><path d="M3 7.5V17l9 4.5 9-4.5V7.5M12 12v9.5" /></>,
  movs: <path d="M7 20V4M3 8l4-4 4 4M17 4v16M13 16l4 4 4-4" />,
  relatorios: <path d="M5 20V11M11 20V5M17 20v-6M3 20h18" />,
  config: <><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" /></>,
  busca: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  mais: <path d="M12 5v14M5 12h14" />,
  menos: <path d="M5 12h14" />,
  fechar: <path d="M6 6l12 12M18 6 6 18" />,
  saida: <path d="M12 19V5M6 11l6-6 6 6" />,
  entrada: <path d="M12 5v14M6 13l6 6 6-6" />,
  ajuste: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
  editar: <path d="M4 20h4L19 9l-4-4L4 16v4z" />,
  lixo: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  sair: <path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h11" />,
  copiar: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></>,
  seta: <path d="m9 6 6 6-6 6" />,
  voltar: <path d="m15 6-6 6 6 6" />,
  baixar: <path d="M12 4v12M6 10l6 6 6-6M4 20h16" />,
  prancheta: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V2h6v2M9 10h6M9 14h6" /></>,
  caixa: <><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z" /><path d="M3 7.5 12 12l9-4.5M12 12v9" /></>,
};
export type NomeIcone = keyof typeof PATHS;

export function Icone({ nome, tam = 20 }: { nome: NomeIcone; tam?: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[nome]}
    </svg>
  );
}

/** Marca do protótipo: quadrado verde-limão com a caixa + "estoque simples". */
export function Logo() {
  return (
    <>
      <span className="brand-mark"><Icone nome="caixa" tam={22} /></span>
      <span className="wordmark">estoque<span>simples</span></span>
    </>
  );
}

export function Avatar({ nome, tam = 38 }: { nome: string; cor?: number; tam?: number }) {
  return (
    <span className="av" style={{ width: tam, height: tam, fontSize: Math.max(10, Math.round(tam * 0.3)) }}>
      {iniciais(nome)}
    </span>
  );
}

/** Barra de nível: cheia no dobro do mínimo, com um traço marcando o mínimo. */
export function Medidor({ produto }: { produto: Pick<Produto, 'quantidade' | 'minimo'> }) {
  const alvo = Math.max(produto.minimo * 2, produto.minimo ? 0 : produto.quantidade, 1);
  const largura = Math.max(0, Math.min(produto.quantidade / alvo, 1)) * 100;
  return (
    <span className={`meter ${statusDe(produto)}`} title={`${numero(produto.quantidade)} em estoque · mínimo ${numero(produto.minimo)}`}>
      <i style={{ width: `${largura.toFixed(1)}%` }} />
      {produto.minimo > 0 && <b style={{ left: `${((produto.minimo / alvo) * 100).toFixed(1)}%` }} />}
    </span>
  );
}

export function TagTipo({ tipo }: { tipo: TipoMovimentacao }) {
  return (
    <span className={`tag ${tipo}`}>
      <Icone nome={tipo} tam={14} />
      {ROTULO_TIPO[tipo]}
    </span>
  );
}

export function TagStatus({ produto }: { produto: Pick<Produto, 'quantidade' | 'minimo'> }) {
  const s = statusDe(produto);
  return <span className={`tag ${s === 'ok' ? 'emdia' : s}`}>{ROTULO_STATUS[s]}</span>;
}

export function Vazio({ titulo, texto, children }: { titulo: string; texto: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <Icone nome="caixa" tam={40} />
      <b>{titulo}</b>
      <span>{texto}</span>
      {children}
    </div>
  );
}
