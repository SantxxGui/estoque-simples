import type { Metadata } from 'next';
import Link from 'next/link';
import { ProdutosLista } from '@/components/ProdutosLista';
import { Icone } from '@/components/ui';
import { exigirUsuario } from '@/lib/auth';
import { lerBanco } from '@/lib/db';
import { pode } from '@/lib/permissoes';

export const metadata: Metadata = { title: 'Produtos' };

export default async function Produtos({ searchParams }: { searchParams: Promise<{ filtro?: string; buscar?: string; q?: string }> }) {
  const usuario = await exigirUsuario();
  const banco = await lerBanco();
  const sp = await searchParams;
  const categorias = [...new Set([...banco.config.categorias, ...banco.produtos.map((p) => p.categoria)])].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  return (
    <>
      <div className="head">
        <div>
          <p className="kick">{banco.produtos.length} produtos em {categorias.length} categorias</p>
          <h1>Produtos</h1>
          <p className="lead">Busque, filtre e acompanhe o nível de cada item.</p>
        </div>
        {pode(usuario.papel, 'produto') && (
          <div className="acts"><Link className="btn pri" href="/produtos/novo"><Icone nome="mais" tam={18} />Novo produto</Link></div>
        )}
      </div>
      <ProdutosLista
        key={`${sp.q ?? ''}|${sp.filtro ?? ''}`}
        buscaInicial={sp.q ?? ''}
        produtos={banco.produtos}
        categorias={categorias}
        podeSaida={pode(usuario.papel, 'saida')}
        filtroInicial={sp.filtro === 'repor' ? 'repor' : sp.filtro === 'zerados' ? 'zerados' : 'todos'}
        focarBusca={sp.buscar === '1'}
      />
    </>
  );
}
