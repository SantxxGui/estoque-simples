/**
 * Componentes visuais simples, sem estado. Funcionam em Server e Client Components.
 */
import type { ReactNode } from 'react';
import { ROTULO_TIPO, statusDe } from '@/lib/estoque';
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

export function Logo() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      <rect x="1" y="13" width="12.5" height="13" rx="2.5" fill="currentColor" />
      <rect x="14.5" y="13" width="12.5" height="13" rx="2.5" fill="#c8371e" />
      <rect x="7.75" y="1.5" width="12.5" height="10.5" rx="2.5" fill="currentColor" opacity=".45" />
    </svg>
  );
}

const CORES = ['#c8371e', '#2e6f8e', '#975f00', '#5b6b2f', '#6b4e8a', '#4a4540'];
export function Avatar({ nome, cor = 0, tam = 40 }: { nome: string; cor?: number; tam?: number }) {
  return (
    <span className="av" style={{ width: tam, height: tam, background: CORES[Math.abs(Math.floor(cor)) % CORES.length] }}>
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
  if (s === 'zerado') return <span className="tag zerado">Zerado</span>;
  if (s === 'baixo') return <span className="tag baixo">Repor</span>;
  return <span className="tag">Em dia</span>;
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

/** Ilustração da tela de login: prateleira com caixas e um espaço vazio (item zerado). */
export function Prateleira() {
  const caixa = (x: number, base: number, w: number, h: number, c: string, k: string) => {
    const y = base - h;
    return (
      <g key={k}>
        <rect x={x} y={y} width={w} height={h} rx={3} fill={c} />
        <rect x={x} y={y} width={w} height={Math.min(10, h * 0.15)} rx={3} fill="#fff" opacity={0.2} />
        <rect x={x + w * 0.72} y={y} width={w * 0.28} height={h} fill="#000" opacity={0.17} />
        <rect x={x + w * 0.4} y={y} width={w * 0.13} height={h * 0.42} fill="#fff" opacity={0.3} />
        {w >= 60 && (
          <>
            <rect x={x + w * 0.09} y={y + h * 0.56} width={w * 0.36} height={h * 0.26} rx={2} fill="#fff" opacity={0.92} />
            <rect x={x + w * 0.13} y={y + h * 0.62} width={w * 0.24} height={3} fill="#141312" opacity={0.55} />
            <rect x={x + w * 0.13} y={y + h * 0.62 + 6} width={w * 0.15} height={3} fill="#141312" opacity={0.35} />
          </>
        )}
      </g>
    );
  };
  const prateleiras: [number, [number, number, number, string, number?][]][] = [
    [118, [[56, 92, 70, '#c8371e'], [156, 72, 50, '#e7e4df'], [236, 118, 84, '#cfc6b8'], [362, 58, 44, '#c79a4a']]],
    [238, [[54, 124, 92, '#e7e4df'], [186, 84, 64, '#c8371e'], [278, 66, 98, '#cfc6b8'], [352, 112, 72, '#e7e4df']]],
    [358, [[58, 82, 60, '#c79a4a'], [148, 128, 100, '#e7e4df'], [284, 92, 76, '#c8371e'], [384, 84, 52, '#cfc6b8'], [394, 60, 40, '#e7e4df', 306]]],
  ];
  return (
    <svg className="shelf" viewBox="0 0 520 400" role="img" aria-label="Prateleira do almoxarifado com caixas e um espaço vazio">
      <ellipse cx="260" cy="384" rx="250" ry="12" fill="#000" opacity=".5" />
      <path d="M46 24 474 118M474 24 46 118M46 130 474 238M474 130 46 238M46 250 474 358M474 250 46 358" stroke="#2b2825" strokeWidth="3" />
      {prateleiras.flatMap(([y, cs], a) => cs.map(([x, w, h, c, b], i) => caixa(x, b ?? y, w, h, c, `${a}-${i}`)))}
      <rect className="slot" x="429" y="64" width="38" height="52" rx="3" fill="none" stroke="#f0603f" strokeWidth="2.5" strokeDasharray="6 5" />
      <circle cx="448" cy="90" r="10" fill="#c8371e" />
      <rect x="443" y="89" width="10" height="2.5" rx="1" fill="#fff" />
      {[118, 238, 358].map((y) => (
        <g key={y}>
          <rect x="28" y={y} width="464" height="12" rx="2" fill="#a39b90" />
          <rect x="28" y={y} width="464" height="3" rx="1.5" fill="#d9d2c7" />
          <rect x="28" y={y + 12} width="464" height="5" fill="#000" opacity=".25" />
        </g>
      ))}
      <rect x="32" y="14" width="14" height="372" rx="2" fill="#6d665e" />
      <rect x="474" y="14" width="14" height="372" rx="2" fill="#6d665e" />
      <rect x="32" y="14" width="4" height="372" fill="#9a9288" />
      <rect x="474" y="14" width="4" height="372" fill="#9a9288" />
    </svg>
  );
}
