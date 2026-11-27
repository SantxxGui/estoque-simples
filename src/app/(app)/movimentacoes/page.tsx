import type { Metadata } from 'next';
import { MovimentacoesLista } from '@/components/MovimentacoesLista';
import { exigirUsuario } from '@/lib/auth';
import { lerBanco } from '@/lib/db';
import { pode } from '@/lib/permissoes';

export const metadata: Metadata = { title: 'Movimentações' };

export default async function Movimentacoes() {
  const usuario = await exigirUsuario();
  const banco = await lerBanco();
  return (
    <MovimentacoesLista
      movimentacoes={[...banco.movimentacoes].sort((a, b) => b.data - a.data)}
      pessoas={banco.usuarios.map((u) => ({ id: u.id, nome: u.nome })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))}
      tipoNovo={pode(usuario.papel, 'entrada') ? 'entrada' : pode(usuario.papel, 'saida') ? 'saida' : null}
      agora={Date.now()}
    />
  );
}
