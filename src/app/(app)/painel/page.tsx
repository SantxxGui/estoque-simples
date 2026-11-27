import type { Metadata } from 'next';
import Link from 'next/link';
import { BotaoMov } from '@/components/Movimentar';
import { LinhaMov } from '@/components/LinhaMov';
import { Icone, Medidor, Vazio } from '@/components/ui';
import { exigirUsuario } from '@/lib/auth';
import { lerBanco } from '@/lib/db';
import { maisRetirados, movimentacoesPorDia, precisaRepor, razaoMinimo, valorEmEstoque } from '@/lib/estoque';
import { DIA, dinheiro, fmtDiaLongo, fmtDiaNumero, fmtDiaRelativo, inicioDoDia, numero, primeiroNome } from '@/lib/format';
import { pode } from '@/lib/permissoes';

export const metadata: Metadata = { title: 'Visão geral' };

const teto = (v: number) => {
  const e = 10 ** Math.floor(Math.log10(v));
  const f = v / e;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e;
};

export default async function Painel() {
  const usuario = await exigirUsuario();
  const banco = await lerBanco();
  const agora = Date.now();
  const hoje = inicioDoDia(agora);
  const produtos = banco.produtos;
  const movs = [...banco.movimentacoes].sort((a, b) => b.data - a.data);

  const repor = produtos.filter(precisaRepor).sort((a, b) => razaoMinimo(a) - razaoMinimo(b));
  const zerados = repor.filter((p) => p.quantidade <= 0).length;
  const baixos = repor.length - zerados;
  const inicioMes = Date.parse(`${new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit' }).format(agora)}-01T00:00:00-03:00`);
  const novosNoMes = produtos.filter((p) => p.criadoEm >= inicioMes).length;
  const valor = produtos.reduce((s, p) => s + valorEmEstoque(p), 0);
  const unidades = produtos.reduce((s, p) => s + p.quantidade, 0);
  const deHoje = movs.filter((m) => m.data >= hoje);
  const saidasHoje = deHoje.filter((m) => m.tipo === 'saida').length;
  const entradasHoje = deHoje.filter((m) => m.tipo === 'entrada').length;
  const semana = movs.filter((m) => m.tipo === 'saida' && m.data < hoje && m.data >= hoje - 7 * DIA);
  const diasUteis = new Set(semana.map((m) => inicioDoDia(m.data))).size;
  const media = diasUteis ? semana.length / diasUteis : 0;

  const dias = movimentacoesPorDia(movs, 14, agora);
  const max = teto(Math.max(1, ...dias.map((d) => Math.max(d.entradas, d.saidas))));
  const totalEntradas = dias.reduce((s, d) => s + d.entradas, 0);
  const totalSaidas = dias.reduce((s, d) => s + d.saidas, 0);
  const top = maisRetirados(movs, 30, agora).slice(0, 8);
  const topMax = Math.max(1, ...top.map((t) => t.quantidade));

  const titulo = repor.length ? `${repor.length} ${repor.length > 1 ? 'itens precisam' : 'item precisa'} de reposição` : 'Estoque em dia, nada para repor';
  const podeEntrada = pode(usuario.papel, 'entrada');

  return (
    <>
      <div className="head">
        <div>
          <p className="kick">Visão geral · Olá, {primeiroNome(usuario.nome)} · {fmtDiaLongo(agora)}</p>
          <h1>{titulo}</h1>
        </div>
        <div className="acts">
          {pode(usuario.papel, 'produto') && <Link className="btn" href="/produtos/novo"><Icone nome="mais" tam={18} />Cadastrar item</Link>}
          {pode(usuario.papel, 'saida') && <BotaoMov tipo="saida" className="btn pri"><Icone nome="saida" tam={18} />Baixa rápida</BotaoMov>}
        </div>
      </div>

      <div className="kpis">
        <Link className="kpi" href="/produtos"><div className="l">Total de produtos</div><div className="v">{produtos.length}</div><div className="s">{novosNoMes ? `+${novosNoMes} este mês` : `${numero(unidades)} unidades`}</div></Link>
        <Link className={`kpi${baixos ? ' warn' : ''}`} href="/produtos?filtro=repor"><div className="l">Estoque baixo</div><div className="v">{baixos}</div><div className="s">Requer atenção</div></Link>
        <Link className={`kpi${zerados ? ' alert' : ''}`} href="/produtos?filtro=zerados"><div className="l">Sem estoque</div><div className="v">{zerados}</div><div className="s">Reposição necessária</div></Link>
        <div className="kpi"><div className="l">Valor em estoque</div><div className="v">{dinheiro(valor)}</div><div className="s">hoje: {saidasHoje} {saidasHoje === 1 ? 'saída' : 'saídas'} · {entradasHoje} {entradasHoje === 1 ? 'entrada' : 'entradas'} · média {numero(Number(media.toFixed(1)))} saídas/dia</div></div>
      </div>

      <div className="g2">
        <section className="panel chartp">
          <div className="ph">
            <h2>Movimentações por dia</h2>
            <div className="legend">
              <span><i className="sw" style={{ background: 'var(--ink)' }} />Entradas <b>{totalEntradas}</b></span>
              <span><i className="sw" style={{ background: 'var(--brick)' }} />Saídas <b>{totalSaidas}</b></span>
              <span>últimos 14 dias</span>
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
            <h2>Repor agora</h2>
            {repor.length > 0 && <Link className="link" href="/relatorios?aba=reposicao">Lista de compras <Icone nome="seta" tam={14} /></Link>}
          </div>
          {repor.length ? (
            <>
              <ul className="rep">
                {repor.slice(0, 6).map((p) => (
                  <li key={p.id}>
                    <div><Link className="plink" href={`/produtos/${p.id}`}><b>{p.nome}</b></Link><span className="sub">{numero(p.quantidade)} de {numero(p.minimo)} {p.unidade} · {p.localizacao}</span></div>
                    <Medidor produto={p} />
                    {podeEntrada ? <BotaoMov tipo="entrada" produtoId={p.id} className="btn sm">Repor</BotaoMov> : <span />}
                  </li>
                ))}
              </ul>
              {repor.length > 6 && <p className="note" style={{ margin: '12px 0 0' }}>e mais {repor.length - 6} na lista de compras.</p>}
            </>
          ) : <Vazio titulo="Tudo acima do mínimo" texto="Nenhum produto precisa de reposição agora." />}
        </section>
      </div>

      <div className="g2">
        <section className="panel">
          <div className="ph"><h2>Últimas movimentações</h2><Link className="link" href="/movimentacoes">Ver histórico <Icone nome="seta" tam={14} /></Link></div>
          {movs.length ? (
            <table className="tbl ledger short">
              <thead><tr><th>Quando</th><th>Tipo</th><th>Produto</th><th className="num">Qtd.</th><th>Por</th></tr></thead>
              <tbody>{movs.slice(0, 7).map((m) => <LinhaMov key={m.id} m={m} agora={agora} />)}</tbody>
            </table>
          ) : <Vazio titulo="Nenhuma movimentação ainda" texto="Use a baixa rápida para registrar a primeira saída." />}
        </section>
        <section className="panel">
          <div className="ph"><h2>Mais retirados</h2><span>últimos 30 dias</span></div>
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
