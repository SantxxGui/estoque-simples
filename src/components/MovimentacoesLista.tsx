'use client';
import { Fragment, useMemo, useState } from 'react';
import { filtrarMovimentacoes, PERIODOS } from '@/lib/consultas';
import { fmtDiaRelativo, inicioDoDia, plural } from '@/lib/format';
import type { Movimentacao, TipoMovimentacao } from '@/lib/types';
import { LinhaMov } from './LinhaMov';
import { BotaoMov } from './Movimentar';
import { Icone, Vazio } from './ui';

const LIMITE = 400;

export function MovimentacoesLista({ movimentacoes, pessoas, tipoNovo, agora }: {
  movimentacoes: Movimentacao[]; pessoas: { id: string; nome: string }[]; tipoNovo: TipoMovimentacao | null; agora: number;
}) {
  const [q, setQ] = useState('');
  const [tipo, setTipo] = useState('todas');
  const [periodo, setPeriodo] = useState('7');
  const [usuario, setUsuario] = useState('');
  const lista = useMemo(() => filtrarMovimentacoes(movimentacoes, { q, tipo, periodo, usuario }, agora), [movimentacoes, q, tipo, periodo, usuario, agora]);
  const cont = { entrada: 0, saida: 0, ajuste: 0 };
  lista.forEach((m) => cont[m.tipo]++);
  const grupos = useMemo(() => {
    const g: { dia: number; itens: Movimentacao[] }[] = [];
    for (const m of lista.slice(0, LIMITE)) {
      const d = inicioDoDia(m.data);
      if (g[g.length - 1]?.dia !== d) g.push({ dia: d, itens: [] });
      g[g.length - 1].itens.push(m);
    }
    return g;
  }, [lista]);
  const csv = `/api/movimentacoes?${new URLSearchParams({ formato: 'csv', q, tipo, periodo, usuario })}`;

  return (
    <>
      <div className="head">
        <div>
          <p className="kick">Histórico do estoque</p>
          <h1>Movimentações</h1>
          <p className="lead">{plural(lista.length, 'registro', 'registros')} · {plural(cont.saida, 'saída', 'saídas')} · {plural(cont.entrada, 'entrada', 'entradas')} · {plural(cont.ajuste, 'ajuste', 'ajustes')}</p>
        </div>
        <div className="acts">
          <a className="btn" href={csv} download><Icone nome="baixar" tam={18} />Exportar CSV</a>
          {tipoNovo && <BotaoMov tipo={tipoNovo} className="btn dark"><Icone nome="mais" tam={18} />Nova movimentação</BotaoMov>}
        </div>
      </div>
      <div className="tools">
        <label className="search">
          <Icone nome="busca" tam={18} />
          <input className="inp" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar produto, pessoa ou observação" autoComplete="off" aria-label="Buscar movimentações" />
        </label>
        <select className="sel" value={periodo} onChange={(e) => setPeriodo(e.target.value)} aria-label="Período">
          {PERIODOS.map(([k, r]) => <option key={k} value={k}>{r}</option>)}
        </select>
        <select className="sel" value={usuario} onChange={(e) => setUsuario(e.target.value)} aria-label="Pessoa">
          <option value="">Todas as pessoas</option>
          {pessoas.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
        </select>
        <div className="seg" role="group" aria-label="Tipo">
          {[['todas', 'Todas'], ['saida', 'Saídas'], ['entrada', 'Entradas'], ['ajuste', 'Ajustes']].map(([k, r]) => (
            <button key={k} type="button" aria-pressed={tipo === k} onClick={() => setTipo(k)}>{r}</button>
          ))}
        </div>
      </div>
      <div className="panel flush">
        {lista.length ? (
          <>
            <div className="scroll">
              <table className="tbl ledger">
                <thead><tr><th>Hora</th><th>Tipo</th><th>Produto</th><th className="num">Qtd.</th><th className="num">Saldo</th><th>Responsável</th><th>Observação</th></tr></thead>
                <tbody>
                  {grupos.map((g) => (
                    <Fragment key={g.dia}>
                      <tr className="grp"><td colSpan={7}>{fmtDiaRelativo(g.dia, agora)} · {plural(g.itens.length, 'movimentação', 'movimentações')}</td></tr>
                      {g.itens.map((m) => <LinhaMov key={m.id} m={m} agora={agora} completa />)}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
            {lista.length > LIMITE && <div className="tfoot">Mostrando as {LIMITE} mais recentes. Use os filtros ou exporte o CSV para ver tudo.</div>}
          </>
        ) : <Vazio titulo="Nada neste filtro" texto="Mude o período, o tipo ou a busca." />}
      </div>
    </>
  );
}
