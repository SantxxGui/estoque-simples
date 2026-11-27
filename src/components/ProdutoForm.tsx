'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { api, ErroCliente } from '@/lib/cliente';
import { proximoSku, UNIDADES } from '@/lib/estoque';
import type { Produto } from '@/lib/types';
import { useToast } from './Toasts';

type Campos = { nome: string; sku: string; categoria: string; unidade: string; quantidadeInicial: string; minimo: string; custo: string; localizacao: string; fornecedor: string };
const dec = (v: number | undefined) => (v === undefined ? '' : String(v).replace('.', ','));

export function ProdutoForm({ produto, categorias, produtos }: { produto?: Produto; categorias: string[]; produtos: Pick<Produto, 'sku'>[] }) {
  const novo = !produto;
  const router = useRouter();
  const toast = useToast();
  const [f, setF] = useState<Campos>({
    nome: produto?.nome ?? '', sku: produto?.sku ?? '', categoria: produto?.categoria ?? '', unidade: produto?.unidade ?? 'un',
    quantidadeInicial: '0', minimo: dec(produto?.minimo ?? 5), custo: dec(produto?.custo), localizacao: produto?.localizacao ?? '', fornecedor: produto?.fornecedor ?? '',
  });
  const [skuManual, setSkuManual] = useState(!novo);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState('');
  const [enviando, setEnviando] = useState(false);

  const mudar = (k: keyof Campos, v: string) => {
    setF((x) => {
      const n = { ...x, [k]: v };
      if (k === 'categoria' && !skuManual) n.sku = v.trim() ? proximoSku(v, produtos as Produto[]) : '';
      return n;
    });
    if (k === 'sku') setSkuManual(true);
    if (erros[k]) setErros(({ [k]: _x, ...r }) => r);
  };

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErroGeral('');
    try {
      const corpo = { ...f, quantidadeInicial: novo ? f.quantidadeInicial : undefined };
      const r = await api<Produto>(novo ? '/api/produtos' : `/api/produtos/${produto!.id}`, novo ? 'POST' : 'PATCH', corpo);
      toast(novo ? 'Produto cadastrado.' : 'Alterações salvas.');
      router.push(`/produtos/${r.id}`);
      router.refresh();
    } catch (err) {
      if (err instanceof ErroCliente) { setErros(err.campos); setErroGeral(Object.keys(err.campos).length ? '' : err.message); }
      else setErroGeral('Não foi possível salvar.');
      setEnviando(false);
    }
  }

  const campo = (k: keyof Campos, rotulo: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}, cls = '') => (
    <label className={`f ${cls}`}>
      {rotulo}
      <input className={`inp${erros[k] ? ' bad' : ''}`} value={f[k]} onChange={(e) => mudar(k, e.target.value)} autoComplete="off" {...extra} />
      {erros[k] && <span className="err">{erros[k]}</span>}
    </label>
  );

  return (
    <form className="panel" onSubmit={salvar} noValidate style={{ display: 'grid', gap: 18, maxWidth: 760 }}>
      <div className="fgrid">
        {campo('nome', 'Nome do produto', { placeholder: 'Ex.: Papel A4 75 g', autoFocus: true }, 'full')}
        <label className="f">
          Categoria
          <input className={`inp${erros.categoria ? ' bad' : ''}`} list="lista-categorias" value={f.categoria} onChange={(e) => mudar('categoria', e.target.value)} placeholder="Escolha ou digite uma nova" autoComplete="off" />
          <datalist id="lista-categorias">{categorias.map((c) => <option key={c} value={c} />)}</datalist>
          {erros.categoria && <span className="err">{erros.categoria}</span>}
        </label>
        <label className="f">
          Unidade
          <select className="sel full" value={f.unidade} onChange={(e) => mudar('unidade', e.target.value)}>
            {[...new Set([...UNIDADES, f.unidade])].map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        </label>
        {campo('sku', 'Código (SKU)', { placeholder: 'Gerado pela categoria' })}
        {novo && campo('quantidadeInicial', 'Estoque inicial', { inputMode: 'decimal' })}
        {campo('minimo', 'Estoque mínimo', { inputMode: 'decimal' })}
        {campo('custo', 'Custo unitário (R$)', { inputMode: 'decimal', placeholder: '0,00' })}
        {campo('localizacao', 'Localização', { placeholder: 'Ex.: A-01-2' })}
        {campo('fornecedor', 'Fornecedor', { placeholder: 'Ex.: Kalunga' }, novo ? '' : 'full')}
      </div>
      {!novo && <p className="hint">Para corrigir o saldo, use <b>Ajuste</b> na ficha do produto. Assim a correção fica registrada no histórico.</p>}
      {novo && <p className="hint">Se o estoque inicial for maior que zero, o sistema registra uma entrada “Saldo inicial” no histórico.</p>}
      {erroGeral && <p className="err" role="alert" style={{ margin: 0 }}>{erroGeral}</p>}
      <div className="mf" style={{ justifyContent: 'flex-start' }}>
        <button className="btn dark" type="submit" disabled={enviando}>{enviando ? 'Salvando…' : novo ? 'Cadastrar produto' : 'Salvar alterações'}</button>
        <Link className="btn ghost" href={novo ? '/produtos' : `/produtos/${produto!.id}`}>Cancelar</Link>
      </div>
    </form>
  );
}
