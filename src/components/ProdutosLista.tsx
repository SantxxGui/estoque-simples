'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { precisaRepor, razaoMinimo, statusDe, valorEmEstoque } from '@/lib/estoque';
import { dinheiro, normalizar, numero } from '@/lib/format';
import type { Produto } from '@/lib/types';
import { BotaoMov } from './Movimentar';
import { Icone, Medidor, Vazio } from './ui';

type Filtro = 'todos' | 'repor' | 'zerados';
type Ordem = 'nome' | 'nivel' | 'valor' | 'categoria';

export function ProdutosLista({ produtos, categorias, podeSaida, filtroInicial, focarBusca, buscaInicial = '' }: {
  produtos: Produto[]; categorias: string[]; podeSaida: boolean; filtroInicial: Filtro; focarBusca: boolean; buscaInicial?: string;
}) {
  const [busca, setBusca] = useState(buscaInicial);
  const [categoria, setCategoria] = useState('');
  const [filtro, setFiltro] = useState<Filtro>(filtroInicial);
  const [ordem, setOrdem] = useState<Ordem>('nome');
  const buscaRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (focarBusca) buscaRef.current?.focus(); }, [focarBusca]);

  const lista = useMemo(() => {
    const q = normalizar(busca);
    let l = produtos;
    if (q) l = l.filter((p) => normalizar(`${p.nome} ${p.sku} ${p.categoria} ${p.localizacao} ${p.fornecedor}`).includes(q));
    if (categoria) l = l.filter((p) => p.categoria === categoria);
    if (filtro === 'repor') l = l.filter(precisaRepor);
    if (filtro === 'zerados') l = l.filter((p) => p.quantidade <= 0);
    const cmp: Record<Ordem, (a: Produto, b: Produto) => number> = {
      nome: (a, b) => a.nome.localeCompare(b.nome, 'pt-BR'),
      nivel: (a, b) => razaoMinimo(a) - razaoMinimo(b),
      valor: (a, b) => valorEmEstoque(b) - valorEmEstoque(a),
      categoria: (a, b) => a.categoria.localeCompare(b.categoria, 'pt-BR') || a.nome.localeCompare(b.nome, 'pt-BR'),
    };
    return [...l].sort(cmp[ordem]);
  }, [produtos, busca, categoria, filtro, ordem]);

  const nRepor = produtos.filter(precisaRepor).length;
  const nZerados = produtos.filter((p) => p.quantidade <= 0).length;
  const filtrando = Boolean(busca || categoria || filtro !== 'todos');
  const total = lista.reduce((s, p) => s + valorEmEstoque(p), 0);

  return (
    <>
      <div className="tools">
        <label className="search">
          <Icone nome="busca" tam={18} />
          <input ref={buscaRef} className="inp" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar nome, código ou local" autoComplete="off" aria-label="Buscar produtos" />
        </label>
        <select className="sel" value={categoria} onChange={(e) => setCategoria(e.target.value)} aria-label="Categoria">
          <option value="">Categorias</option>
          {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="sel" value={ordem} onChange={(e) => setOrdem(e.target.value as Ordem)} aria-label="Ordenar">
          <option value="nome">Nome (A–Z)</option>
          <option value="nivel">Menor nível</option>
          <option value="valor">Maior valor</option>
          <option value="categoria">Categoria</option>
        </select>
        <div className="seg" role="group" aria-label="Situação">
          {([['todos', 'Todos', produtos.length], ['repor', 'Para repor', nRepor], ['zerados', 'Zerados', nZerados]] as const).map(([k, r, c]) => (
            <button key={k} type="button" aria-pressed={filtro === k} onClick={() => setFiltro(k)}>{r} <span className="c">{c}</span></button>
          ))}
        </div>
      </div>
      <div className="panel flush">
        {lista.length ? (
          <>
            <div className="scroll">
              <table className="tbl prodt">
                <thead>
                  <tr><th>Produto</th><th>Categoria</th><th style={{ minWidth: 110 }}>Nível</th><th className="num">Estoque</th><th className="num">Custo un.</th><th className="num">Valor</th><th><span className="sub">Ação</span></th></tr>
                </thead>
                <tbody>
                  {lista.map((p) => (
                    <tr key={p.id}>
                      <td className="pn"><Link className="plink" href={`/produtos/${p.id}`}>{p.nome}</Link><span className="sub">{p.sku}{p.localizacao ? ` · ${p.localizacao}` : ''}</span></td>
                      <td className="c">{p.categoria}</td>
                      <td className="m"><Medidor produto={p} /></td>
                      <td className="num q"><b className={`st-${statusDe(p)}`}>{numero(p.quantidade)}</b> <small>{p.unidade}</small><span className="sub">mín. {numero(p.minimo)}</span></td>
                      <td className="num cu">{dinheiro(p.custo)}</td>
                      <td className="num v">{dinheiro(valorEmEstoque(p))}</td>
                      <td className="a">
                        {podeSaida && p.quantidade > 0 && (
                          <BotaoMov tipo="saida" produtoId={p.id} className="btn icon sm" rotulo={`Registrar saída de ${p.nome}`}><Icone nome="saida" tam={18} /></BotaoMov>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="tfoot">{lista.length} {lista.length === 1 ? 'item' : 'itens'}{filtrando ? ' no filtro' : ''} · {dinheiro(total)} em estoque</div>
          </>
        ) : (
          <Vazio titulo={filtrando ? 'Nenhum produto encontrado' : 'Nenhum produto cadastrado'} texto={filtrando ? 'Tente outra busca ou limpe os filtros.' : 'Cadastre o primeiro produto para começar.'}>
            {filtrando && <button type="button" className="btn sm" style={{ marginTop: 8 }} onClick={() => { setBusca(''); setCategoria(''); setFiltro('todos'); }}>Limpar filtros</button>}
          </Vazio>
        )}
      </div>
    </>
  );
}
