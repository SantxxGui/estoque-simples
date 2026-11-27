import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ProdutoAcoes } from '@/components/ProdutoAcoes';
import { Icone, Medidor, TagStatus } from '@/components/ui';
import { exigirUsuario } from '@/lib/auth';
import { lerBanco } from '@/lib/db';
import { ROTULO_TIPO, statusDe, valorEmEstoque } from '@/lib/estoque';
import { DIA, dinheiro, fmtDiaMesHora, fmtData, numero, primeiroNome } from '@/lib/format';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = (await lerBanco()).produtos.find((x) => x.id === id);
  return { title: p?.nome ?? 'Produto' };
}

export default async function FichaProduto({ params }: Props) {
  const usuario = await exigirUsuario();
  const { id } = await params;
  const banco = await lerBanco();
  const p = banco.produtos.find((x) => x.id === id);
  if (!p) notFound();
  const movs = banco.movimentacoes.filter((m) => m.produtoId === id).sort((a, b) => b.data - a.data);
  const agora = Date.now();
  const saidas30 = movs.filter((m) => m.tipo === 'saida' && m.data >= agora - 30 * DIA).reduce((s, m) => s + m.quantidade, 0);
  const cobertura = saidas30 ? p.quantidade / (saidas30 / 30) : null;
  const st = statusDe(p);
  return (
    <>
      <div className="head">
        <div>
          <p className="kick"><Link href="/produtos">Produtos</Link> · {p.sku} · {p.categoria}</p>
          <h1>{p.nome}</h1>
        </div>
        <ProdutoAcoes produtoId={p.id} nome={p.nome} papel={usuario.papel} temSaldo={p.quantidade > 0} />
      </div>
      <div className="ficha">
        <section className="panel">
          <div className="big"><span className={`bn st-${st}`}>{numero(p.quantidade)}</span><span className="bu">{p.unidade} em estoque</span><TagStatus produto={p} /></div>
          <Medidor produto={p} />
          <dl className="facts">
            <div><dt>Estoque mínimo</dt><dd>{numero(p.minimo)} {p.unidade}</dd></div>
            <div><dt>Localização</dt><dd>{p.localizacao || '—'}</dd></div>
            <div><dt>Fornecedor</dt><dd>{p.fornecedor || '—'}</dd></div>
            <div><dt>Custo unitário</dt><dd>{dinheiro(p.custo)}</dd></div>
            <div><dt>Valor em estoque</dt><dd>{dinheiro(valorEmEstoque(p))}</dd></div>
            <div><dt>Consumo em 30 dias</dt><dd>{numero(saidas30)} {p.unidade}</dd></div>
            <div><dt>Cobertura</dt><dd className={cobertura !== null && cobertura < 7 ? 'st-zerado' : ''}>{cobertura === null ? 'sem consumo' : cobertura < 1 ? 'acabou' : `${numero(Math.floor(cobertura))} dias`}</dd></div>
            <div><dt>Cadastrado em</dt><dd>{fmtData(p.criadoEm)}</dd></div>
          </dl>
          {p.observacoes && <p className="note" style={{ margin: '16px 0 0' }}><b>Observações:</b> {p.observacoes}</p>}
        </section>
        <section className="panel">
          <div className="ph"><h2>Ficha de estoque (Kardex)</h2><span>{movs.length} {movs.length === 1 ? 'movimentação' : 'movimentações'}</span></div>
          {movs.length ? (
            <div className="scroll">
              <table className="tbl">
                <thead><tr><th>Data</th><th>Histórico</th><th className="num">Entrada</th><th className="num">Saída</th><th className="num">Saldo</th></tr></thead>
                <tbody>
                  {movs.slice(0, 100).map((m) => (
                    <tr key={m.id}>
                      <td className="num t">{fmtDiaMesHora(m.data)}</td>
                      <td>{ROTULO_TIPO[m.tipo]} · {primeiroNome(m.usuarioNome)}{m.observacao && <span className="sub">{m.observacao}</span>}</td>
                      <td className="num pos">{m.delta > 0 ? numero(m.delta) : ''}</td>
                      <td className="num neg">{m.delta < 0 ? numero(-m.delta) : ''}</td>
                      <td className="num"><b>{numero(m.saldo)}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="mute" style={{ margin: 0 }}>Nenhuma movimentação registrada ainda.</p>}
          <p className="note" style={{ margin: '14px 0 0' }}><Icone nome="ajuste" tam={14} /> Cada linha guarda o saldo após a movimentação, como na ficha Kardex em papel.</p>
        </section>
      </div>
    </>
  );
}
