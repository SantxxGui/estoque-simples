import type { Metadata } from 'next';
import Link from 'next/link';
import { BotaoMov } from '@/components/Movimentar';
import { LinhaMov } from '@/components/LinhaMov';
import { Icone, Medidor, TagStatus, Vazio } from '@/components/ui';
import { exigirUsuario } from '@/lib/auth';
import { lerBanco } from '@/lib/db';
import { maisRetirados, movimentacoesPorDia, precisaRepor, razaoMinimo } from '@/lib/estoque';
import { fmtDiaLongo, fmtDiaNumero, fmtDiaRelativo, fmtQuando, numero, plural } from '@/lib/format';
import { pode } from '@/lib/permissoes';

export const metadata: Metadata = { title: 'Visão geral' };

const teto = (v: number) => {
  const e = 10 ** Math.floor(Math.log10(v));
  const f = v / e;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e;
};

/** Tela "Visão geral" do protótipo: métricas, Produtos recentes e Ações rápidas. */
export default async function Painel() {
  const usuario = await exigirUsuario();
  const banco = await lerBanco();
  const agora = Date.now();
  const produtos = banco.produtos;
  const movs = [...banco.movimentacoes].sort((a, b) => b.data - a.data);

  const repor = produtos.filter(precisaRepor).sort((a, b) => razaoMinimo(a) - razaoMinimo(b));
  const zerados = repor.filter((p) => p.quantidade <= 0).length;
  const baixos = repor.length - zerados;
  const inicioMes = Date.parse(`${new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit' }).format(agora)}-01T00:00:00-03:00`);
  const novosNoMes = produtos.filter((p) => p.criadoEm >= inicioMes).length;
  const unidades = produtos.reduce((s, p) => s + p.quantidade, 0);

  // Produtos recentes: os que tiveram a movimentação mais recente
  const ultimaMov = new Map<string, number>();
  for (const m of movs) if (!ultimaMov.has(m.produtoId)) ultimaMov.set(m.produtoId, m.data);
  const recentes = [...produtos].sort((a, b) => (ultimaMov.get(b.id) ?? b.atualizadoEm) - (ultimaMov.get(a.id) ?? a.atualizadoEm)).slice(0, 6);

  const dias = movimentacoesPorDia(movs, 14, agora);
  const max = teto(Math.max(1, ...dias.map((d) => Math.max(d.entradas, d.saidas))));
  const totalEntradas = dias.reduce((s, d) => s + d.entradas, 0);
  const totalSaidas = dias.reduce((s, d) => s + d.saidas, 0);
  const top = maisRetirados(movs, 30, agora).slice(0, 6);
  const topMax = Math.max(1, ...top.map((t) => t.quantidade));
  const podeEntrada = pode(usuario.papel, 'entrada');

  return (
    <>
      <div className="head">
        <div>
          <p className="kick">{fmtDiaLongo(agora).toUpperCase()}</p>
          <h1>Visão geral</h1>
          <p className="lead">Acompanhe os principais números do seu estoque.</p>
        </div>
        <div className="acts">
          {pode(usuario.papel, 'produto') && <Link className="btn pri" href="/produtos/novo"><Icone nome="mais" tam={18} />Cadastrar item</Link>}
        </div>
      </div>

      {repor.length > 0 && (
        <div className="aviso">
          <Icone nome="caixa" tam={18} />
          <span><b>{plural(repor.length, 'item precisa', 'itens precisam')} de reposição.</b> O alerta é gerado quando o saldo chega ao estoque mínimo.</span>
          <Link className="link" href="/relatorios?aba=reposicao">Ver lista de compras <Icone nome="seta" tam={14} /></Link>
        </div>
      )}

      <section className="metrics">
        <Link className="metric" href="/produtos">
          <span className="metric-ic"><Icone nome="caixa" /></span>
          <div><span>Total de produtos</span><strong>{produtos.length}</strong><small>{novosNoMes ? `+${novosNoMes} este mês` : `${numero(unidades)} unidades em estoque`}</small></div>
        </Link>
        <Link className="metric" href="/produtos?filtro=repor">
          <span className="metric-ic warn"><Icone nome="relatorios" /></span>
          <div><span>Estoque baixo</span><strong>{baixos}</strong><small className="warn">Requer atenção</small></div>
        </Link>
        <Link className="metric" href="/produtos?filtro=zerados">
          <span className="metric-ic danger"><Icone nome="prancheta" /></span>
          <div><span>Sem estoque</span><strong>{zerados}</strong><small className="danger">Reposição necessária</small></div>
        </Link>
      </section>

      <div className="dash-grid">
        <section className="panel flush">
          <div className="ph"><div><h2>Produtos recentes</h2><span>Últimas atualizações no estoque</span></div><Link className="link" href="/produtos">Ver produtos <Icone nome="seta" tam={14} /></Link></div>
          <div className="scroll">
            <table className="tbl stack">
              <thead><tr><th>Produto</th><th>Estoque</th><th>Status</th><th className="num">Atualizado</th></tr></thead>
              <tbody>
                {recentes.map((p) => (
                  <tr key={p.id}>
                    <td><Link className="plink" href={`/produtos/${p.id}`}>{p.nome}</Link><span className="sub">#{p.sku}</span></td>
                    <td data-l="Estoque">{numero(p.quantidade)} {p.unidade}.</td>
                    <td data-l="Status"><TagStatus produto={p} /></td>
                    <td className="num t" data-l="Atualizado">{fmtQuando(ultimaMov.get(p.id) ?? p.atualizadoEm, agora)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel flush qa">
          <div className="ph"><div><h2>Ações rápidas</h2><span>Acesse os atalhos mais usados</span></div></div>
          {pode(usuario.papel, 'produto') && (
            <Link className="qa-item" href="/produtos/novo">
              <span className="metric-ic"><Icone nome="mais" /></span>
              <span><strong>Novo produto</strong><small>Cadastre um item no estoque</small></span>
              <Icone nome="seta" tam={18} />
            </Link>
          )}
          {pode(usuario.papel, 'saida') && (
            <BotaoMov tipo="saida" className="qa-item">
              <span className="metric-ic"><Icone nome="saida" /></span>
              <span><strong>Registrar baixa</strong><small>Saída de item em 3 cliques</small></span>
              <Icone nome="seta" tam={18} />
            </BotaoMov>
          )}
          <Link className="qa-item" href="/relatorios">
            <span className="metric-ic"><Icone nome="relatorios" /></span>
            <span><strong>Gerar relatório</strong><small>Exporte os dados do período</small></span>
            <Icone nome="seta" tam={18} />
          </Link>
        </section>
      </div>

      <div className="g2">
        <section className="panel chartp">
          <div className="ph">
            <div><h2>Movimentações por dia</h2><span>Últimos 14 dias</span></div>
            <div className="legend">
              <span><i className="sw" style={{ background: 'var(--brand)' }} />Entradas <b>{totalEntradas}</b></span>
              <span><i className="sw" style={{ background: 'var(--danger)' }} />Saídas <b>{totalSaidas}</b></span>
            </div>
          </div>
          <div className="chart">
            <div className="yax"><span>{max}</span><span>{max / 2}</span><span>0</span></div>
            <div className="plot">
              {dias.map((d, k) => (
                <div key={d.dia} className={`bcol${k === dias.length - 1 ? ' today' : ''}`} title={`${fmtDiaRelativo(d.dia, agora)}: ${d.entradas} entradas, ${d.saidas} saídas`}>
                  <i className="in" style={{ height: `${(d.entradas / max) * 100}%`, animationDelay: `${k * 25}ms` }} />
                  <i className="out" style={{ height: `${(d.saidas / max) * 100}%`, animationDelay: `${k * 25 + 60}ms` }} />
                </div>
              ))}
            </div>
            <div className="xrow">
              {dias.map((d, k) => <span key={d.dia} className={k === dias.length - 1 ? 't' : ''}>{fmtDiaNumero(d.dia)}</span>)}
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="ph">
            <div><h2>Repor agora</h2><span>Itens no estoque mínimo ou abaixo</span></div>
            {repor.length > 0 && <Link className="link" href="/relatorios?aba=reposicao">Lista de compras <Icone nome="seta" tam={14} /></Link>}
          </div>
          {repor.length ? (
            <>
              <ul className="rep">
                {repor.slice(0, 5).map((p) => (
                  <li key={p.id}>
                    <div><Link className="plink" href={`/produtos/${p.id}`}><b>{p.nome}</b></Link><span className="sub">{numero(p.quantidade)} de {numero(p.minimo)} {p.unidade} · {p.localizacao}</span></div>
                    <Medidor produto={p} />
                    {podeEntrada ? <BotaoMov tipo="entrada" produtoId={p.id} className="btn sm">Repor</BotaoMov> : <span />}
                  </li>
                ))}
              </ul>
              {repor.length > 5 && <p className="note" style={{ margin: '12px 0 0' }}>e mais {repor.length - 5} na lista de compras.</p>}
            </>
          ) : <Vazio titulo="Tudo acima do mínimo" texto="Nenhum produto precisa de reposição agora." />}
        </section>
      </div>

      <div className="g2">
        <section className="panel">
          <div className="ph"><div><h2>Últimas movimentações</h2><span>Entradas, saídas e ajustes</span></div><Link className="link" href="/movimentacoes">Ver histórico <Icone nome="seta" tam={14} /></Link></div>
          {movs.length ? (
            <table className="tbl ledger short">
              <thead><tr><th>Quando</th><th>Tipo</th><th>Produto</th><th className="num">Qtd.</th><th>Por</th></tr></thead>
              <tbody>{movs.slice(0, 6).map((m) => <LinhaMov key={m.id} m={m} agora={agora} />)}</tbody>
            </table>
          ) : <Vazio titulo="Nenhuma movimentação ainda" texto="Use a baixa rápida para registrar a primeira saída." />}
        </section>
        <section className="panel">
          <div className="ph"><div><h2>Mais retirados</h2><span>Últimos 30 dias</span></div></div>
          {top.length ? (
            <div className="bars">
              {top.map((t) => (
                <div key={t.produtoId} className="bar">
                  <span className="t">{t.nome}</span>
                  <span className="val">{numero(t.quantidade)} <small>{t.unidade}</small></span>
                  <span className="tr"><i style={{ width: `${((t.quantidade / topMax) * 100).toFixed(1)}%` }} /></span>
                </div>
              ))}
            </div>
          ) : <Vazio titulo="Sem retiradas" texto="Nenhuma saída nos últimos 30 dias." />}
        </section>
      </div>
    </>
  );
}
