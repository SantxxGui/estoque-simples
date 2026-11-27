import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { BotaoCopiar } from '@/components/BotaoCopiar';
import { BotaoImprimir } from '@/components/BotaoImprimir';
import { LinhaMov } from '@/components/LinhaMov';
import { Icone, TagStatus, Vazio } from '@/components/ui';
import { exigirUsuario } from '@/lib/auth';
import { lerBanco } from '@/lib/db';
import { diaParaMs } from '@/lib/consultas';
import { cobertura, curvaABC, listaDeCompras, porPessoa, precisaRepor, ROTULO_TIPO, statusDe, sugestaoCompra, valorEmEstoque } from '@/lib/estoque';
import { DIA, dinheiro, fmtData, fmtDiaMesHora, inicioDoDia, numero, plural } from '@/lib/format';
import type { Banco } from '@/lib/types';

export const metadata: Metadata = { title: 'Relatórios' };

const ABAS = [
  ['gerar', 'Gerar relatório'],
  ['hoje', 'Movimentação do dia'],
  ['reposicao', 'Reposição'],
  ['consumo', 'Consumo e cobertura'],
  ['abc', 'Curva ABC'],
] as const;
type Aba = (typeof ABAS)[number][0];

type Params = { aba?: string; tipo?: string; de?: string; ate?: string; gerar?: string };

export default async function Relatorios({ searchParams }: { searchParams: Promise<Params> }) {
  await exigirUsuario();
  const sp = await searchParams;
  const aba: Aba = ABAS.some(([k]) => k === sp.aba) ? (sp.aba as Aba) : 'gerar';
  const banco = await lerBanco();
  const agora = Date.now();
  const [titulo, conteudo] = aba === 'gerar'
    ? relGerar(banco, agora, sp)
    : { hoje: relHoje, reposicao: relReposicao, consumo: relConsumo, abc: relABC }[aba](banco, agora);
  return (
    <>
      <div className="head"><div><p className="kick">Relatórios · análise de estoque</p><h1>{titulo}</h1></div></div>
      <div className="tools no-print">
        <nav className="seg" aria-label="Relatórios">
          {ABAS.map(([k, r]) => <Link key={k} href={`/relatorios?aba=${k}`} aria-current={aba === k ? 'page' : undefined}>{r}</Link>)}
        </nav>
      </div>
      {conteudo}
    </>
  );
}

function relHoje(banco: Banco, agora: number): [string, ReactNode] {
  const hoje = inicioDoDia(agora);
  const movs = banco.movimentacoes.filter((m) => m.data >= hoje).sort((a, b) => b.data - a.data);
  if (!movs.length) return ['Nenhuma movimentação hoje', <div key="v" className="panel"><Vazio titulo="O dia ainda está em branco" texto="As entradas e saídas registradas hoje aparecem aqui." /></div>];
  const cont = { entrada: 0, saida: 0, ajuste: 0 };
  movs.forEach((m) => cont[m.tipo]++);
  const itens = new Map<string, { id: string; nome: string; entrou: number; saiu: number }>();
  for (const m of movs) {
    const o = itens.get(m.produtoId) ?? { id: m.produtoId, nome: m.produtoNome, entrou: 0, saiu: 0 };
    if (m.delta > 0) o.entrou += m.delta; else o.saiu -= m.delta;
    itens.set(m.produtoId, o);
  }
  const pessoas = porPessoa(movs, hoje);
  const pmax = Math.max(1, ...pessoas.map((p) => p.total));
  return [`${plural(movs.length, 'movimentação', 'movimentações')} hoje`, (
    <>
      <div className="kpis">
        <div className="kpi"><div className="l">Saídas</div><div className="v">{cont.saida}</div></div>
        <div className="kpi"><div className="l">Entradas</div><div className="v">{cont.entrada}</div></div>
        <div className="kpi"><div className="l">Ajustes</div><div className="v">{cont.ajuste}</div></div>
        <div className="kpi"><div className="l">Itens diferentes</div><div className="v">{itens.size}</div></div>
      </div>
      <div className="g2">
        <section className="panel">
          <div className="ph"><h2>Itens movimentados</h2></div>
          <table className="tbl stack">
            <thead><tr><th>Produto</th><th className="num">Entrou</th><th className="num">Saiu</th><th className="num">Saldo atual</th></tr></thead>
            <tbody>
              {[...itens.values()].sort((a, b) => b.saiu - a.saiu).map((o) => {
                const p = banco.produtos.find((x) => x.id === o.id);
                return (
                  <tr key={o.id}>
                    <td><Link className="plink" href={`/produtos/${o.id}`}>{o.nome}</Link></td>
                    <td className="num" data-l="Entrou">{o.entrou ? numero(o.entrou) : '—'}</td>
                    <td className="num" data-l="Saiu">{o.saiu ? numero(o.saiu) : '—'}</td>
                    <td className="num" data-l="Saldo atual">{p ? <><b className={`st-${statusDe(p)}`}>{numero(p.quantidade)}</b> <small>{p.unidade}</small></> : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
        <section className="panel">
          <div className="ph"><h2>Por pessoa</h2><span>movimentações</span></div>
          <div className="bars">
            {pessoas.map((p) => (
              <div key={p.usuarioId} className="bar ink"><span className="t">{p.nome}</span><span className="val">{p.total}</span><span className="tr"><i style={{ width: `${(p.total / pmax) * 100}%` }} /></span></div>
            ))}
          </div>
        </section>
      </div>
      <section className="panel">
        <div className="ph"><h2>Registro do dia</h2></div>
        <table className="tbl ledger">
          <thead><tr><th>Hora</th><th>Tipo</th><th>Produto</th><th className="num">Qtd.</th><th className="num">Saldo</th><th>Responsável</th><th>Observação</th></tr></thead>
          <tbody>{movs.map((m) => <LinhaMov key={m.id} m={m} agora={agora} completa />)}</tbody>
        </table>
      </section>
    </>
  )];
}

function relReposicao(banco: Banco): [string, ReactNode] {
  const { itens, grupos, total } = listaDeCompras(banco.produtos);
  if (!itens.length) return ['Nada para repor', <div key="v" className="panel"><Vazio titulo="Todos os itens estão acima do mínimo" texto="Quando algum produto chegar ao mínimo, ele entra nesta lista." /></div>];
  return [`${dinheiro(total)} para repor ${plural(itens.length, 'item', 'itens')}`, (
    <section className="panel">
      <div className="ph"><h2>Lista de compras por fornecedor</h2><BotaoCopiar url="/api/relatorios/compras" rotulo="Copiar lista" /></div>
      <p className="note">A quantidade sugerida leva cada item ao dobro do estoque mínimo.</p>
      {grupos.map((g) => (
        <div key={g.fornecedor} className="supp">
          <h3>{g.fornecedor}<span>{dinheiro(g.total)}</span></h3>
          <table className="tbl stack">
            <thead><tr><th>Produto</th><th className="num">Atual</th><th className="num">Mínimo</th><th className="num">Comprar</th><th className="num">Custo un.</th><th className="num">Subtotal</th></tr></thead>
            <tbody>
              {g.itens.map(({ produto: p, comprar, subtotal }) => (
                <tr key={p.id}>
                  <td><Link className="plink" href={`/produtos/${p.id}`}>{p.nome}</Link></td>
                  <td className="num" data-l="Atual"><b className={`st-${statusDe(p)}`}>{numero(p.quantidade)}</b></td>
                  <td className="num" data-l="Mínimo">{numero(p.minimo)}</td>
                  <td className="num" data-l="Comprar"><b>{numero(comprar)}</b> <small>{p.unidade}</small></td>
                  <td className="num" data-l="Custo un.">{dinheiro(p.custo)}</td>
                  <td className="num" data-l="Subtotal">{dinheiro(subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      <div className="tfoot total"><span>Total estimado</span><span>{dinheiro(total)}</span></div>
    </section>
  )];
}

function relConsumo(banco: Banco, agora: number): [string, ReactNode] {
  const linhas = cobertura(banco.produtos, banco.movimentacoes, 30, agora);
  const criticos = linhas.filter((l) => l.dias < 7).length;
  const pessoas = porPessoa(banco.movimentacoes, agora - 30 * DIA, 'saida');
  const pmax = Math.max(1, ...pessoas.map((p) => p.total));
  return [criticos ? `${criticos} ${criticos > 1 ? 'itens acabam' : 'item acaba'} em menos de 7 dias` : 'Nenhum item acaba nesta semana', (
    <div className="g2">
      <section className="panel">
        <div className="ph"><h2>Cobertura do estoque</h2><span>pelas saídas dos últimos 30 dias</span></div>
        <table className="tbl stack">
          <thead><tr><th>Produto</th><th className="num">Saídas 30 d</th><th className="num">Média/dia</th><th className="num">Estoque</th><th className="num">Cobertura</th></tr></thead>
          <tbody>
            {linhas.map((l) => (
              <tr key={l.produto.id}>
                <td><Link className="plink" href={`/produtos/${l.produto.id}`}>{l.produto.nome}</Link></td>
                <td className="num" data-l="Saídas 30 d">{l.saidas ? <>{numero(l.saidas)} <small>{l.produto.unidade}</small></> : '—'}</td>
                <td className="num" data-l="Média/dia">{l.mediaDia ? numero(Number(l.mediaDia.toFixed(2))) : '—'}</td>
                <td className="num" data-l="Estoque">{numero(l.produto.quantidade)}</td>
                <td className={`num cov ${l.dias < 7 ? 'c1' : l.dias < 15 ? 'c2' : ''}`} data-l="Cobertura">
                  {l.dias === Infinity ? 'sem consumo' : l.dias < 1 ? 'acabou' : `${numero(Math.floor(l.dias))} dias`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="panel">
        <div className="ph"><h2>Retiradas por pessoa</h2><span>30 dias</span></div>
        {pessoas.length ? (
          <div className="bars">
            {pessoas.map((p) => (
              <div key={p.usuarioId} className="bar"><span className="t">{p.nome}</span><span className="val">{p.total}</span><span className="tr"><i style={{ width: `${(p.total / pmax) * 100}%` }} /></span></div>
            ))}
          </div>
        ) : <Vazio titulo="Sem retiradas" texto="Nenhuma saída nos últimos 30 dias." />}
        <p className="note" style={{ margin: '16px 0 0' }}>Cobertura é quantos dias o saldo atual dura no ritmo médio de consumo. Abaixo de 7 dias fica em vermelho, abaixo de 15 em ocre.</p>
      </section>
    </div>
  )];
}

function relABC(banco: Banco): [string, ReactNode] {
  const { linhas, resumo, total } = curvaABC(banco.produtos);
  const cor = { A: '#c8371e', B: '#975f00', C: '#6d665e' };
  const a = resumo[0];
  return [`${plural(a.itens, 'item concentra', 'itens concentram')} ${Math.round(a.percentual * 100)}% do valor parado`, (
    <>
      <section className="panel mb">
        <div className="ph"><h2>Curva ABC do valor em estoque</h2><span>total {dinheiro(total)}</span></div>
        <div className="abc">
          {resumo.filter((r) => r.valor > 0).map((r) => <div key={r.classe} style={{ width: `${(r.percentual * 100).toFixed(2)}%`, background: cor[r.classe] }}>{r.classe}</div>)}
        </div>
        <div className="abcl">
          {resumo.map((r) => <span key={r.classe}><b>Classe {r.classe}</b> · {plural(r.itens, 'item', 'itens')} · {dinheiro(r.valor)} ({Math.round(r.percentual * 100)}%)</span>)}
        </div>
        <p className="note" style={{ margin: '12px 0 0' }}>A classe A soma os primeiros 80% do valor e merece contagem e compra mais cuidadosas. B soma os 15% seguintes, e C o restante.</p>
      </section>
      <section className="panel flush">
        <div className="scroll">
          <table className="tbl">
            <thead><tr><th>Classe</th><th>Produto</th><th className="num">Estoque</th><th className="num">Valor</th><th className="num">% do total</th><th className="num">% acumulado</th></tr></thead>
            <tbody>
              {linhas.map((l) => (
                <tr key={l.produto.id}>
                  <td><span className="cl" style={{ background: cor[l.classe] }}>{l.classe}</span></td>
                  <td><Link className="plink" href={`/produtos/${l.produto.id}`}>{l.produto.nome}</Link></td>
                  <td className="num">{numero(l.produto.quantidade)} <small>{l.produto.unidade}</small></td>
                  <td className="num">{dinheiro(l.valor)}</td>
                  <td className="num">{numero(Number((l.percentual * 100).toFixed(1)))}%</td>
                  <td className="num">{numero(Number((l.acumulado * 100).toFixed(1)))}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )];
}

const TIPOS_RELATORIO = { posicao: 'Posição atual do estoque', movimentacoes: 'Movimentações', criticos: 'Itens críticos' } as const;
type TipoRel = keyof typeof TIPOS_RELATORIO;
const isoDia = (t: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(t);

/** Tela "Relatórios" do protótipo: escolher tipo e período, gerar e exportar. */
function relGerar(banco: Banco, agora: number, sp: Params): [string, ReactNode] {
  const tipo: TipoRel = sp.tipo && sp.tipo in TIPOS_RELATORIO ? (sp.tipo as TipoRel) : 'posicao';
  const hojeIso = isoDia(agora);
  const deIso = diaParaMs(sp.de) !== undefined ? sp.de! : `${hojeIso.slice(0, 8)}01`;
  const ateIso = diaParaMs(sp.ate) !== undefined ? sp.ate! : hojeIso;
  const de = diaParaMs(deIso)!;
  const ate = diaParaMs(ateIso)! + DIA;
  const gerado = sp.gerar === '1';
  const movs = banco.movimentacoes.filter((m) => m.data >= de && m.data < ate).sort((a, b) => b.data - a.data);
  const entradas = movs.filter((m) => m.tipo === 'entrada').reduce((s, m) => s + m.quantidade, 0);
  const saidas = movs.filter((m) => m.tipo === 'saida').reduce((s, m) => s + m.quantidade, 0);
  const ajustes = movs.filter((m) => m.tipo === 'ajuste').reduce((s, m) => s + m.delta, 0);
  const saldo = entradas - saidas + ajustes;
  const porCategoria = new Map<string, { itens: number; valor: number }>();
  for (const p of banco.produtos) {
    const o = porCategoria.get(p.categoria) ?? { itens: 0, valor: 0 };
    o.itens++; o.valor += valorEmEstoque(p);
    porCategoria.set(p.categoria, o);
  }
  const cats = [...porCategoria.entries()].sort((a, b) => b[1].itens - a[1].itens);
  const maxCat = Math.max(1, ...cats.map(([, c]) => c.itens));
  const produtos = [...banco.produtos].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const criticos = produtos.filter(precisaRepor).sort((a, b) => a.quantidade / (a.minimo || 1) - b.quantidade / (b.minimo || 1));
  const periodo = `${fmtData(de)} a ${fmtData(ate - 1)}`;
  const csv = `/api/movimentacoes?${new URLSearchParams({ formato: 'csv', periodo: 'tudo', de: deIso, ate: ateIso })}`;
  const total = tipo === 'posicao' ? produtos.length : tipo === 'criticos' ? criticos.length : movs.length;

  return [gerado ? `${TIPOS_RELATORIO[tipo]}` : 'Relatórios', (
    <>
      <section className="panel mb no-print">
        <div className="secao-t" style={{ marginBottom: 16 }}><span><Icone nome="relatorios" tam={18} /></span><div><b>Gerar novo relatório</b><span className="sub">Escolha o tipo e o período desejado</span></div></div>
        <form method="get" action="/relatorios" className="report-form">
          <input type="hidden" name="aba" value="gerar" />
          <input type="hidden" name="gerar" value="1" />
          <label className="f">Tipo de relatório
            <select className="sel full" name="tipo" defaultValue={tipo}>
              {Object.entries(TIPOS_RELATORIO).map(([k, r]) => <option key={k} value={k}>{r}</option>)}
            </select>
          </label>
          <label className="f">Data inicial<input className="inp" type="date" name="de" defaultValue={deIso} max={hojeIso} /></label>
          <label className="f">Data final<input className="inp" type="date" name="ate" defaultValue={ateIso} max={hojeIso} /></label>
          <button className="btn pri" type="submit"><Icone nome="relatorios" tam={18} />Gerar relatório</button>
        </form>
      </section>

      {gerado && (
        <div className="success no-print" role="status">
          <span className="ok-ic">✓</span>
          <div><b>Relatório gerado com sucesso</b><span className="sub">Os dados abaixo foram atualizados para o período selecionado ({periodo}).</span></div>
          <div className="acts"><BotaoImprimir />{tipo === 'movimentacoes' && <a className="btn sm" href={csv} download><Icone nome="baixar" tam={16} />Exportar CSV</a>}</div>
        </div>
      )}
      <div className="print-only"><h2>Estoque Simples · {TIPOS_RELATORIO[tipo]}</h2><p>{banco.config.empresa} · período {periodo} · gerado em {fmtData(agora)}</p></div>

      <div className="g2 even">
        <section className="panel">
          <div className="ph"><h2>Distribuição por categoria</h2><span>{plural(banco.produtos.length, 'produto cadastrado', 'produtos cadastrados')}</span></div>
          <div className="bars">
            {cats.map(([c, o]) => (
              <div key={c} className="bar ink"><span className="t">{c}</span><span className="val">{o.itens} <small>{dinheiro(o.valor)}</small></span><span className="tr"><i style={{ width: `${(o.itens / maxCat) * 100}%` }} /></span></div>
            ))}
          </div>
        </section>
        <section className="panel">
          <div className="ph"><h2>Resumo do período</h2><span>{periodo}</span></div>
          <dl className="resumo">
            <div><dt>Entradas registradas</dt><dd>+ {numero(entradas)} un.</dd></div>
            <div><dt>Saídas registradas</dt><dd className="st-zerado">− {numero(saidas)} un.</dd></div>
            {ajustes !== 0 && <div><dt>Ajustes de inventário</dt><dd>{ajustes > 0 ? '+' : '−'} {numero(Math.abs(ajustes))} un.</dd></div>}
            <div className="tot"><dt>Saldo do período</dt><dd>{saldo >= 0 ? '+' : '−'} {numero(Math.abs(saldo))} un.</dd></div>
          </dl>
          <p className="note" style={{ margin: '12px 0 0' }}>{saldo >= 0 ? '✓ Saldo positivo no período analisado.' : 'Saldo negativo: saiu mais do que entrou no período.'} Soma de unidades de todos os itens, em {plural(movs.length, 'movimentação', 'movimentações')}.</p>
        </section>
      </div>

      <section className="panel flush">
        <div className="ph" style={{ padding: '16px 20px 0' }}><h2>{TIPOS_RELATORIO[tipo]}</h2><span>{plural(total, 'registro', 'registros')}</span></div>
        <div className="scroll">
          {tipo === 'posicao' && (
            <table className="tbl stack">
              <thead><tr><th>Produto</th><th>Categoria</th><th className="num">Estoque</th><th className="num">Mínimo</th><th>Situação</th><th className="num">Valor</th></tr></thead>
              <tbody>{produtos.map((p) => (
                <tr key={p.id}><td><Link className="plink" href={`/produtos/${p.id}`}>{p.nome}</Link><span className="sub">{p.sku}</span></td><td data-l="Categoria">{p.categoria}</td><td className="num" data-l="Estoque">{numero(p.quantidade)} <small>{p.unidade}</small></td><td className="num" data-l="Mínimo">{numero(p.minimo)}</td><td data-l="Situação"><TagStatus produto={p} /></td><td className="num" data-l="Valor">{dinheiro(valorEmEstoque(p))}</td></tr>
              ))}</tbody>
            </table>
          )}
          {tipo === 'criticos' && (criticos.length ? (
            <table className="tbl stack">
              <thead><tr><th>Produto</th><th className="num">Estoque</th><th className="num">Mínimo</th><th>Situação</th><th className="num">Comprar</th><th className="num">Custo estimado</th></tr></thead>
              <tbody>{criticos.map((p) => (
                <tr key={p.id}><td><Link className="plink" href={`/produtos/${p.id}`}>{p.nome}</Link><span className="sub">{p.fornecedor}</span></td><td className="num" data-l="Estoque">{numero(p.quantidade)} <small>{p.unidade}</small></td><td className="num" data-l="Mínimo">{numero(p.minimo)}</td><td data-l="Situação"><TagStatus produto={p} /></td><td className="num" data-l="Comprar"><b>{numero(sugestaoCompra(p))}</b></td><td className="num" data-l="Custo estimado">{dinheiro(sugestaoCompra(p) * p.custo)}</td></tr>
              ))}</tbody>
            </table>
          ) : <Vazio titulo="Nenhum item crítico" texto="Todos os produtos estão acima do estoque mínimo." />)}
          {tipo === 'movimentacoes' && (movs.length ? (
            <table className="tbl stack">
              <thead><tr><th>Produto</th><th>Data</th><th>Tipo</th><th className="num">Qtd.</th><th className="num">Saldo</th><th>Responsável</th><th>Motivo</th></tr></thead>
              <tbody>{movs.map((m) => (
                <tr key={m.id}><td><Link className="plink" href={`/produtos/${m.produtoId}`}>{m.produtoNome}</Link></td><td className="nw" data-l="Data">{fmtDiaMesHora(m.data)}</td><td data-l="Tipo">{ROTULO_TIPO[m.tipo]}</td><td className={`num ${m.delta > 0 ? 'pos' : 'neg'}`} data-l="Qtd.">{m.delta > 0 ? '+' : '−'}{numero(Math.abs(m.delta))} <small>{m.unidade}</small></td><td className="num" data-l="Saldo">{numero(m.saldo)}</td><td data-l="Responsável">{m.usuarioNome}</td><td className="obs" data-l="Motivo">{m.observacao}</td></tr>
              ))}</tbody>
            </table>
          ) : <Vazio titulo="Nenhuma movimentação no período" texto="Escolha outras datas." />)}
        </div>
      </section>
    </>
  )];
}
