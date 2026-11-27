import type { Papel, TipoMovimentacao } from './types';

export type Acao =
  | TipoMovimentacao // 'entrada' | 'saida' | 'ajuste'
  | 'produto' // cadastrar e editar produtos
  | 'excluir' // excluir produtos
  | 'categorias'
  | 'equipe' // gerenciar usuários
  | 'admin'; // backup e restauração

export const PAPEIS: Record<Papel, string> = {
  admin: 'Administrador',
  estoquista: 'Estoquista',
  colaborador: 'Colaborador',
};

export const DESCRICAO_PAPEIS: Record<Papel, string> = {
  admin: 'Faz tudo, inclusive gerenciar a equipe e os dados.',
  estoquista: 'Cadastra produtos e registra entradas, saídas e ajustes.',
  colaborador: 'Registra retiradas (saídas) e consulta o estoque.',
};

/** Regra única de permissão, usada no servidor (API) e na interface. */
export function pode(papel: Papel | undefined | null, acao: Acao): boolean {
  if (!papel) return false;
  if (papel === 'admin') return true;
  if (papel === 'estoquista') return !['equipe', 'excluir', 'admin'].includes(acao);
  return acao === 'saida';
}
