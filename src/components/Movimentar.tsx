'use client';
/**
 * Janela de movimentação (baixa rápida, entrada e ajuste), disponível em todo o sistema.
 * Fluxo de 3 cliques: abrir → escolher o item → confirmar.
 */
import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { api, ErroCliente } from '@/lib/cliente';
import { ROTULO_TIPO, statusDe, sugestaoCompra } from '@/lib/estoque';
import { arred, lerNumero, normalizar, numero } from '@/lib/format';
import { pode } from '@/lib/permissoes';
import type { Movimentacao, Papel, Produto, TipoMovimentacao } from '@/lib/types';
import { Icone } from './ui';
import { useToast } from './Toasts';

export type ProdutoResumo = Pick<Produto, 'id' | 'nome' | 'sku' | 'quantidade' | 'minimo' | 'unidade' | 'localizacao' | 'categoria'>;
type Ctx = { abrir: (tipo?: TipoMovimentacao, produtoId?: string) => void };

const MovCtx = createContext<Ctx>({ abrir: () => {} });
export const useMovimentar = () => useContext(MovCtx);

/** Botão que abre a janela de movimentação já com tipo e produto escolhidos. */
export function BotaoMov({ tipo, produtoId, className = 'btn', rotulo, children }: { tipo: TipoMovimentacao; produtoId?: string; className?: string; rotulo?: string; children: ReactNode }) {
  const { abrir } = useMovimentar();
  return <button type="button" className={className} aria-label={rotulo} title={rotulo} onClick={() => abrir(tipo, produtoId)}>{children}</button>;
}

type Estado = { tipo: TipoMovimentacao; produtoId: string | null; busca: string; sel: number; qtd: string; contagem: string; obs: string };

export function MovProvider({ produtos, recentes, papel, children }: { produtos: ProdutoResumo[]; recentes: string[]; papel: Papel; children: ReactNode }) {
  const [e, setE] = useState<Estado | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const router = useRouter();
  const toast = useToast();
  const buscaRef = useRef<HTMLInputElement>(null);
  const qtdRef = useRef<HTMLInputElement>(null);
  const tipos = (['saida', 'entrada', 'ajuste'] as const).filter((t) => pode(papel, t));
  const mapa = useMemo(() => new Map(produtos.map((p) => [p.id, p])), [produtos]);

  const valorInicial = (tipo: TipoMovimentacao, p?: ProdutoResumo) =>
    tipo === 'entrada' && p ? String(sugestaoCompra(p as Produto)) : '1';

  const abrir = useCallback((tipo: TipoMovimentacao = 'saida', produtoId?: string) => {
    const t = pode(papel, tipo) ? tipo : 'saida';
    if (!pode(papel, t)) { toast('Seu perfil não registra movimentações.', { erro: true }); return; }
    const p = produtoId ? mapa.get(produtoId) : undefined;
    setErro('');
    setE({ tipo: t, produtoId: p?.id ?? null, busca: '', sel: 0, qtd: valorInicial(t, p), contagem: p ? String(p.quantidade).replace('.', ',') : '', obs: '' });
  }, [papel, mapa, toast]);

  const fechar = useCallback(() => { setE(null); setErro(''); }, []);
  const produto = e?.produtoId ? mapa.get(e.produtoId) : undefined;

  // foco automático
  useEffect(() => {
    if (!e) return;
    const t = setTimeout(() => {
      if (e.produtoId) { qtdRef.current?.focus(); qtdRef.current?.select(); } else buscaRef.current?.focus();
    }, 30);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [e?.produtoId, e?.tipo, e === null]);

  // atalhos globais: Ctrl/⌘+K abre a baixa rápida; Esc fecha
  useEffect(() => {
    const h = (ev: KeyboardEvent) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); if (!e) abrir('saida'); }
      else if (ev.key === 'Escape' && e) fechar();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [e, abrir, fechar]);

  useEffect(() => {
    document.body.style.overflow = e ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [e]);

  const resultados = useMemo(() => {
    if (!e) return [];
    const q = normalizar(e.busca);
    if (q) return produtos.filter((p) => normalizar(`${p.nome} ${p.sku} ${p.categoria} ${p.localizacao}`).includes(q)).slice(0, 7);
    const rec = recentes.map((id) => mapa.get(id)).filter(Boolean) as ProdutoResumo[];
    return [...rec, ...produtos.filter((p) => !recentes.includes(p.id))].slice(0, 7);
  }, [e, produtos, recentes, mapa]);

  const calculo = useMemo(() => {
    if (!e || !produto) return null;
    if (e.tipo === 'ajuste') {
      const c = lerNumero(e.contagem);
      if (!(c >= 0)) return { erro: 'Informe a contagem física.' };
      const delta = arred(c - produto.quantidade);
      if (delta === 0) return { erro: 'O saldo já é esse. Nada para ajustar.' };
      return { quantidade: Math.abs(delta), delta, depois: c };
    }
    const q = lerNumero(e.qtd);
    if (!(q > 0)) return { erro: 'Informe uma quantidade maior que zero.' };
    if (e.tipo === 'saida' && q > produto.quantidade) return { erro: `Só há ${numero(produto.quantidade)} ${produto.unidade} em estoque.` };
    const delta = e.tipo === 'saida' ? -q : q;
    return { quantidade: q, delta, depois: arred(produto.quantidade + delta) };
  }, [e, produto]);

  const atualizar = (parcial: Partial<Estado>) => setE((x) => (x ? { ...x, ...parcial } : x));
  const escolher = (p: ProdutoResumo) => atualizar({ produtoId: p.id, qtd: valorInicial(e!.tipo, p), contagem: String(p.quantidade).replace('.', ',') });
  const passo = (campo: 'qtd' | 'contagem', v: number) => {
    const x = lerNumero(e![campo]);
    atualizar({ [campo]: String(Math.max(0, arred((Number.isNaN(x) ? 0 : x) + v))).replace('.', ',') });
  };

  async function desfazer(id: string) {
    try {
      await api(`/api/movimentacoes/${id}`, 'DELETE');
      toast('Movimentação desfeita.');
      router.refresh();
    } catch (err) {
      toast(err instanceof ErroCliente ? err.message : 'Não foi possível desfazer.', { erro: true });
    }
  }

  async function enviar(ev: FormEvent) {
    ev.preventDefault();
    if (!e) return;
    if (!produto) { const r = resultados[e.sel]; if (r) escolher(r); return; }
    if (!calculo || 'erro' in calculo || enviando) return;
    setEnviando(true);
    setErro('');
    try {
      const corpo = e.tipo === 'ajuste'
        ? { tipo: e.tipo, produtoId: produto.id, novoSaldo: calculo.depois, observacao: e.obs }
        : { tipo: e.tipo, produtoId: produto.id, quantidade: calculo.quantidade, observacao: e.obs };
      const r = await api<{ movimentacao: Movimentacao; produto: Produto }>('/api/movimentacoes', 'POST', corpo);
      const st = statusDe(r.produto);
      const aviso = e.tipo === 'saida' && st !== 'ok' ? (st === 'zerado' ? ' · o item zerou' : ' · chegou ao mínimo') : '';
      fechar();
      router.refresh();
      toast(`${ROTULO_TIPO[e.tipo]} de ${numero(r.movimentacao.quantidade)} ${produto.unidade} · ${produto.nome}${aviso}`, {
        acao: { rotulo: 'Desfazer', fn: () => desfazer(r.movimentacao.id) },
      });
    } catch (err) {
      setErro(err instanceof ErroCliente ? err.message : 'Não foi possível registrar.');
    } finally {
      setEnviando(false);
    }
  }

  const titulo = e?.tipo === 'saida' ? 'Baixa de item' : e?.tipo === 'entrada' ? 'Entrada de item' : 'Ajuste de saldo';
  const stDepois = calculo && !('erro' in calculo) && produto ? statusDe({ quantidade: calculo.depois, minimo: produto.minimo }) : 'ok';

  return (
    <MovCtx.Provider value={{ abrir }}>
      {children}
      {e && (
        <div className="scrim" onMouseDown={(ev) => ev.target === ev.currentTarget && fechar()}>
          <form className="modal" onSubmit={enviar} role="dialog" aria-modal="true" aria-label={titulo}>
            <div className="mh">
              <h2>{titulo}</h2>
              <button type="button" className="btn icon ghost" onClick={fechar} aria-label="Fechar"><Icone nome="fechar" /></button>
            </div>
            {tipos.length > 1 && (
              <div className="seg" role="group" aria-label="Tipo de movimentação">
                {tipos.map((t) => (
                  <button key={t} type="button" aria-pressed={e.tipo === t} onClick={() => { setErro(''); atualizar({ tipo: t, qtd: valorInicial(t, produto) }); }}>{ROTULO_TIPO[t]}</button>
                ))}
              </div>
            )}
            {!produto ? (
              <>
                <label className="search">
                  <Icone nome="busca" tam={18} />
                  <input ref={buscaRef} autoFocus className="inp" value={e.busca} placeholder="Buscar item pelo nome ou código" autoComplete="off" aria-label="Buscar item"
                    onChange={(ev) => atualizar({ busca: ev.target.value, sel: 0 })}
                    onKeyDown={(ev) => {
                      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
                        ev.preventDefault();
                        const n = resultados.length;
                        if (n) atualizar({ sel: (e.sel + (ev.key === 'ArrowDown' ? 1 : n - 1)) % n });
                      }
                    }} />
                </label>
                <p className="lbl">{e.busca ? 'Resultados' : 'Usados recentemente'}</p>
                {resultados.length ? (
                  <ul className="res">
                    {resultados.map((p, i) => (
                      <li key={p.id}>
                        <button type="button" className={i === e.sel ? 'on' : ''} onClick={() => escolher(p)}>
                          <span><b>{p.nome}</b><span className="sub">{p.sku} · {p.localizacao || p.categoria}</span></span>
                          <span className="q"><b className={`st-${statusDe(p)}`}>{numero(p.quantidade)}</b> <small>{p.unidade}</small></span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mute" style={{ margin: 0 }}>Nenhum item encontrado. Confira o nome ou cadastre o produto.</p>
                )}
              </>
            ) : (
              <>
                <div className="picked">
                  <div><b>{produto.nome}</b><span className="sub">{produto.sku} · {produto.localizacao || produto.categoria} · em estoque {numero(produto.quantidade)} {produto.unidade}</span></div>
                  <button type="button" className="btn sm" onClick={() => atualizar({ produtoId: null })}>Trocar</button>
                </div>
                {e.tipo === 'ajuste' ? (
                  <label className="f">Contagem física (novo saldo)
                    <div className="stepper">
                      <button type="button" className="btn" onClick={() => passo('contagem', -1)} aria-label="Menos um"><Icone nome="menos" /></button>
                      <input ref={qtdRef} autoFocus onFocus={(ev) => ev.target.select()} className="inp" inputMode="decimal" value={e.contagem} onChange={(ev) => atualizar({ contagem: ev.target.value })} autoComplete="off" />
                      <button type="button" className="btn" onClick={() => passo('contagem', 1)} aria-label="Mais um"><Icone nome="mais" /></button>
                    </div>
                  </label>
                ) : (
                  <>
                    <label className="f">Quantidade em {produto.unidade}
                      <div className="stepper">
                        <button type="button" className="btn" onClick={() => passo('qtd', -1)} aria-label="Menos um"><Icone nome="menos" /></button>
                        <input ref={qtdRef} autoFocus onFocus={(ev) => ev.target.select()} className="inp" inputMode="decimal" value={e.qtd} onChange={(ev) => atualizar({ qtd: ev.target.value })} autoComplete="off" />
                        <button type="button" className="btn" onClick={() => passo('qtd', 1)} aria-label="Mais um"><Icone nome="mais" /></button>
                      </div>
                    </label>
                    <div className="chips">
                      {(e.tipo === 'saida' ? [1, 2, 5, 10] : [5, 10, 20, 50]).map((v) => (
                        <button key={v} type="button" onClick={() => atualizar({ qtd: String(v) })}>{v}</button>
                      ))}
                      {e.tipo === 'entrada' && produto.minimo > 0 && (
                        <button type="button" onClick={() => atualizar({ qtd: String(sugestaoCompra(produto as Produto)) })}>Completar {sugestaoCompra(produto as Produto)}</button>
                      )}
                      {e.tipo === 'saida' && produto.quantidade > 0 && (
                        <button type="button" onClick={() => atualizar({ qtd: String(produto.quantidade).replace('.', ',') })}>Tudo ({numero(produto.quantidade)})</button>
                      )}
                    </div>
                  </>
                )}
                {calculo && 'erro' in calculo ? (
                  <div className="prev bad">{calculo.erro}</div>
                ) : calculo ? (
                  <div className={`prev ${stDepois}`}>
                    <span>Saldo</span><b>{numero(produto.quantidade)}</b><span>→</span><b>{numero(calculo.depois)}</b>
                    <span>{produto.unidade}{stDepois !== 'ok' && produto.minimo > 0 ? ' · fica no mínimo ou abaixo' : ''}</span>
                  </div>
                ) : null}
                <label className="f">
                  <span>{e.tipo === 'saida' ? 'Destino ou motivo' : e.tipo === 'entrada' ? 'Nota fiscal ou fornecedor' : 'Motivo do ajuste'} <span className="sub" style={{ display: 'inline' }}>(opcional)</span></span>
                  <input className="inp" value={e.obs} maxLength={160} onChange={(ev) => atualizar({ obs: ev.target.value })} autoComplete="off"
                    placeholder={e.tipo === 'saida' ? 'Ex.: Laboratório de informática' : e.tipo === 'entrada' ? 'Ex.: NF 41230' : 'Ex.: Contagem do inventário'} />
                </label>
                {erro && <div className="prev bad">{erro}</div>}
                <button type="submit" className={`btn go ${e.tipo === 'saida' ? 'pri' : 'dark'}`} disabled={!calculo || 'erro' in calculo || enviando}>
                  {enviando ? 'Registrando…' : `Confirmar ${ROTULO_TIPO[e.tipo].toLowerCase()}${calculo && !('erro' in calculo) ? ` · ${e.tipo === 'ajuste' ? (calculo.delta > 0 ? '+' : '−') : ''}${numero(calculo.quantidade)} ${produto.unidade}` : ''}`}
                </button>
              </>
            )}
          </form>
        </div>
      )}
    </MovCtx.Provider>
  );
}
