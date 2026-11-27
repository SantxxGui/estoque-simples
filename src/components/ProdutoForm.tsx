'use client';
/**
 * Tela "Cadastrar novo item" / "Editar produto", no mesmo arranjo do protótipo:
 * 01 Informações básicas · 02 Controle de estoque · 03 Onde fica · Observações,
 * com o cartão "Antes de salvar" e o progresso do cadastro ao lado.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import { api, ErroCliente } from '@/lib/cliente';
import { proximoSku, UNIDADES } from '@/lib/estoque';
import type { Produto } from '@/lib/types';
import { useToast } from './Toasts';
import { Icone } from './ui';

type Campos = { nome: string; sku: string; categoria: string; unidade: string; quantidadeInicial: string; minimo: string; custo: string; localizacao: string; fornecedor: string; observacoes: string };
const dec = (v: number | undefined) => (v === undefined ? '' : String(v).replace('.', ','));

export function ProdutoForm({ produto, categorias, produtos }: { produto?: Produto; categorias: string[]; produtos: Pick<Produto, 'sku'>[] }) {
  const novo = !produto;
  const router = useRouter();
  const toast = useToast();
  const [f, setF] = useState<Campos>({
    nome: produto?.nome ?? '', sku: produto?.sku ?? '', categoria: produto?.categoria ?? '', unidade: produto?.unidade ?? 'un',
    quantidadeInicial: '', minimo: dec(produto?.minimo), custo: dec(produto?.custo), localizacao: produto?.localizacao ?? '',
    fornecedor: produto?.fornecedor ?? '', observacoes: produto?.observacoes ?? '',
  });
  const [skuManual, setSkuManual] = useState(!novo);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState('');
  const [enviando, setEnviando] = useState(false);

  const obrigatorios: (keyof Campos)[] = novo ? ['nome', 'sku', 'categoria', 'quantidadeInicial', 'minimo'] : ['nome', 'sku', 'categoria', 'minimo'];
  const preenchidos = obrigatorios.filter((k) => f[k].trim() !== '').length;
  const progresso = Math.round((preenchidos / obrigatorios.length) * 100);

  const mudar = (k: keyof Campos, v: string) => {
    setF((x) => {
      const n = { ...x, [k]: v };
      if (k === 'categoria' && !skuManual) n.sku = v.trim() ? proximoSku(v, produtos as Produto[]) : '';
      return n;
    });
    if (k === 'sku') setSkuManual(true);
    setErroGeral('');
    if (erros[k]) setErros(({ [k]: _x, ...r }) => r);
  };

  async function salvar(e: FormEvent) {
    e.preventDefault();
    const faltando: Record<string, string> = {};
    if (f.nome.trim().length < 2) faltando.nome = 'Informe o nome do produto.';
    if (!f.categoria.trim()) faltando.categoria = 'Informe a categoria.';
    if (novo && f.quantidadeInicial.trim() === '') faltando.quantidadeInicial = 'Informe a quantidade inicial (pode ser 0).';
    if (f.minimo.trim() === '') faltando.minimo = 'Informe o estoque mínimo.';
    if (Object.keys(faltando).length) {
      setErros(faltando);
      setErroGeral('Preencha os campos obrigatórios destacados.');
      return;
    }
    setEnviando(true);
    setErroGeral('');
    try {
      const corpo = { ...f, quantidadeInicial: novo ? f.quantidadeInicial : undefined };
      const r = await api<Produto>(novo ? '/api/produtos' : `/api/produtos/${produto!.id}`, novo ? 'POST' : 'PATCH', corpo);
      toast(novo ? 'Produto salvo com sucesso' : 'Alterações salvas com sucesso');
      router.push(`/produtos/${r.id}`);
      router.refresh();
    } catch (err) {
      if (err instanceof ErroCliente) {
        setErros((x) => ({ ...x, ...err.campos }));
        setErroGeral(Object.keys(err.campos).length ? 'Confira os campos destacados.' : err.message);
      } else setErroGeral('Não foi possível salvar.');
      setEnviando(false);
    }
  }

  const campo = (k: keyof Campos, rotulo: ReactNode, extra: InputHTMLAttributes<HTMLInputElement> = {}, cls = '') => (
    <label className={`f ${cls}`}>
      <span>{rotulo}</span>
      <input className={`inp${erros[k] ? ' bad' : ''}`} value={f[k]} onChange={(e) => mudar(k, e.target.value)} autoComplete="off" {...extra} />
      {erros[k] && <span className="err">{erros[k]}</span>}
    </label>
  );
  const voltar = novo ? '/produtos' : `/produtos/${produto!.id}`;

  return (
    <form onSubmit={salvar} noValidate>
      <div className="head">
        <div>
          <p className="kick"><Link href={voltar}>← {novo ? 'Produtos' : produto!.nome}</Link></p>
          <h1>{novo ? 'Cadastrar novo item' : 'Editar produto'}</h1>
          <p className="mute" style={{ margin: '8px 0 0' }}>{novo ? 'Preencha os dados para adicionar um produto ao estoque.' : 'Altere os dados do produto. O saldo muda só por movimentação.'}</p>
        </div>
        <div className="acts">
          <Link className="btn ghost" href={voltar}>Cancelar</Link>
          <button className="btn dark" type="submit" disabled={enviando}><Icone nome="caixa" tam={18} />{enviando ? 'Salvando…' : 'Salvar produto'}</button>
        </div>
      </div>

      <div className="form-layout">
        <div className="panel form-main">
          <Secao n="01" titulo="Informações básicas" sub="Identificação principal do produto">
            <div className="fgrid">
              {campo('nome', 'Nome do produto *', { placeholder: 'Ex.: Café torrado e moído 500 g', autoFocus: true }, 'full')}
              {campo('sku', 'Código / SKU *', { placeholder: 'Gerado pela categoria' })}
              <label className="f">
                <span>Categoria *</span>
                <input className={`inp${erros.categoria ? ' bad' : ''}`} list="lista-categorias" value={f.categoria} onChange={(e) => mudar('categoria', e.target.value)} placeholder="Selecione ou digite uma nova" autoComplete="off" />
                <datalist id="lista-categorias">{categorias.map((c) => <option key={c} value={c} />)}</datalist>
                {erros.categoria && <span className="err">{erros.categoria}</span>}
              </label>
            </div>
          </Secao>
          <Secao n="02" titulo="Controle de estoque" sub="Quantidades e valor do item">
            <div className="fgrid three">
              {novo && campo('quantidadeInicial', 'Quantidade inicial *', { inputMode: 'decimal', placeholder: '0' })}
              {campo('minimo', 'Estoque mínimo *', { inputMode: 'decimal', placeholder: '5' })}
              {campo('custo', 'Custo unitário (R$)', { inputMode: 'decimal', placeholder: '0,00' })}
              <label className="f">
                <span>Unidade</span>
                <select className="sel full" value={f.unidade} onChange={(e) => mudar('unidade', e.target.value)}>
                  {[...new Set([...UNIDADES, f.unidade])].map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
              </label>
            </div>
          </Secao>
          <Secao n="03" titulo="Onde fica e de quem compra" sub="Ajuda a achar o item e a montar a lista de compras">
            <div className="fgrid">
              {campo('localizacao', 'Localização', { placeholder: 'Ex.: A-01-2' })}
              {campo('fornecedor', 'Fornecedor', { placeholder: 'Ex.: Kalunga' })}
            </div>
          </Secao>
          <label className="f">
            <span>Observações</span>
            <textarea className="inp" rows={4} value={f.observacoes} maxLength={500} onChange={(e) => mudar('observacoes', e.target.value)} placeholder="Informações adicionais sobre o produto…" />
          </label>
          {erroGeral && <p className="err" role="alert" style={{ margin: 0 }}>{erroGeral}</p>}
        </div>

        <aside className="form-aside">
          <div className="panel tip">
            <Icone nome="caixa" tam={22} />
            <b>Antes de salvar</b>
            <p className="note" style={{ margin: 0 }}>Confira os campos obrigatórios (*) e defina um estoque mínimo: é ele que dispara o alerta de reposição.</p>
          </div>
          <div className="panel">
            <div className="ph" style={{ marginBottom: 10 }}><b>Progresso do cadastro</b><span>{progresso}%</span></div>
            <div className="progress"><i style={{ width: `${progresso}%` }} /></div>
            <p className="note" style={{ margin: '10px 0 0' }}>{progresso === 100 ? 'Tudo pronto para salvar.' : `Faltam ${obrigatorios.length - preenchidos} campo${obrigatorios.length - preenchidos > 1 ? 's' : ''} obrigatório${obrigatorios.length - preenchidos > 1 ? 's' : ''}.`}</p>
          </div>
          {novo && <p className="note" style={{ margin: 0 }}>Se a quantidade inicial for maior que zero, o sistema registra uma entrada “Saldo inicial” no histórico.</p>}
        </aside>
      </div>
    </form>
  );
}

function Secao({ n, titulo, sub, children }: { n: string; titulo: string; sub: string; children: ReactNode }) {
  return (
    <section className="secao">
      <div className="secao-t"><span>{n}</span><div><b>{titulo}</b><span className="sub">{sub}</span></div></div>
      {children}
    </section>
  );
}
