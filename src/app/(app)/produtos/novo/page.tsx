import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ProdutoForm } from '@/components/ProdutoForm';
import { exigirUsuario } from '@/lib/auth';
import { lerBanco } from '@/lib/db';
import { pode } from '@/lib/permissoes';

export const metadata: Metadata = { title: 'Novo produto' };

export default async function NovoProduto() {
  const usuario = await exigirUsuario();
  if (!pode(usuario.papel, 'produto')) redirect('/produtos');
  const banco = await lerBanco();
  const categorias = [...new Set([...banco.config.categorias, ...banco.produtos.map((p) => p.categoria)])].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  return (
    <>
      <div className="head"><div><p className="kick"><Link href="/produtos">Produtos</Link></p><h1>Novo produto</h1></div></div>
      <ProdutoForm categorias={categorias} produtos={banco.produtos.map((p) => ({ sku: p.sku }))} />
    </>
  );
}
