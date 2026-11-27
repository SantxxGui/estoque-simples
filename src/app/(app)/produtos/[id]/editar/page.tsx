import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { ProdutoForm } from '@/components/ProdutoForm';
import { exigirUsuario } from '@/lib/auth';
import { lerBanco } from '@/lib/db';
import { pode } from '@/lib/permissoes';

export const metadata: Metadata = { title: 'Editar produto' };

export default async function EditarProduto({ params }: { params: Promise<{ id: string }> }) {
  const usuario = await exigirUsuario();
  const { id } = await params;
  if (!pode(usuario.papel, 'produto')) redirect(`/produtos/${id}`);
  const banco = await lerBanco();
  const produto = banco.produtos.find((p) => p.id === id);
  if (!produto) notFound();
  const categorias = [...new Set([...banco.config.categorias, ...banco.produtos.map((p) => p.categoria)])].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  return <ProdutoForm produto={produto} categorias={categorias} produtos={banco.produtos.map((p) => ({ sku: p.sku }))} />;
}
