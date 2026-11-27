import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { BotaoCopiar } from '@/components/BotaoCopiar';
import { LinhaMov } from '@/components/LinhaMov';
import { Vazio } from '@/components/ui';
import { exigirUsuario } from '@/lib/auth';
import { lerBanco } from '@/lib/db';
import { cobertura, curvaABC, listaDeCompras, porPessoa, statusDe } from '@/lib/estoque';
import { DIA, dinheiro, inicioDoDia, numero, plural } from '@/lib/format';
import type { Banco } from '@/lib/types';

export const metadata: Metadata = { title: 'Relatórios' };

const ABAS = [
  ['hoje', 'Movimentação do dia'],
  ['reposicao', 'Reposição'],
  ['consumo', 'Consumo e cobertura'],
  ['abc', 'Curva ABC'],
] as const;
type Aba = (typeof ABAS)[number][0];

export default async function Relatorios({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  await exigirUsuario();
  const { aba: a } = await searchParams;
  const aba: Aba = ABAS.some(([k]) => k === a) ? (a as Aba) : 'hoje';
  const banco = await lerBanco();
  const agora = Date.now();
  const [titulo, conteudo] = { hoje: relHoje, reposicao: relReposicao, consumo: relConsumo, abc: relABC }[aba](banco, agora);
  return (
    <>
      <div className="head"><div><p className="kick">Relatórios</p><h1>{titulo}</h1></div></div>
      <div className="tools">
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
