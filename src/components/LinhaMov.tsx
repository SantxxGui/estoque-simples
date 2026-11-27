import Link from 'next/link';
import { fmtHora, fmtQuando, numero, primeiroNome } from '@/lib/format';
import type { Movimentacao } from '@/lib/types';
import { TagTipo } from './ui';

/** Linha de movimentação. `completa` mostra saldo e observação (tela de histórico). */
export function LinhaMov({ m, agora, completa = false }: { m: Movimentacao; agora: number; completa?: boolean }) {
  const sinal = m.delta > 0 ? '+' : m.delta < 0 ? '−' : '±';
  return (
    <tr>
      <td className="num t">{completa ? fmtHora(m.data) : fmtQuando(m.data, agora)}</td>
      <td className="k"><TagTipo tipo={m.tipo} /></td>
      <td className="pn"><Link className="plink" href={`/produtos/${m.produtoId}`}>{m.produtoNome}</Link></td>
      <td className={`num q ${m.delta > 0 ? 'pos' : 'neg'}`}>{sinal}{numero(Math.abs(m.delta))} <small>{m.unidade}</small></td>
      {completa && <td className="num s">{numero(m.saldo)}</td>}
      <td className="w">{completa ? m.usuarioNome : primeiroNome(m.usuarioNome)}</td>
      {completa && <td className="obs">{m.observacao}</td>}
    </tr>
  );
}
