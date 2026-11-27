export type Papel = 'admin' | 'estoquista' | 'colaborador';
export type TipoMovimentacao = 'entrada' | 'saida' | 'ajuste';

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  cargo: string;
  papel: Papel;
  ativo: boolean;
  cor: number;
  senhaHash: string;
  criadoEm: number;
}

/** Usuário sem dados sensíveis — é o que trafega para o navegador. */
export type UsuarioPublico = Omit<Usuario, 'senhaHash'>;

export interface Produto {
  id: string;
  nome: string;
  sku: string;
  categoria: string;
  unidade: string;
  quantidade: number;
  minimo: number;
  custo: number;
  localizacao: string;
  fornecedor: string;
  /** Informações adicionais (opcional). */
  observacoes?: string;
  criadoEm: number;
  atualizadoEm: number;
}

export interface Movimentacao {
  id: string;
  produtoId: string;
  produtoNome: string;
  unidade: string;
  tipo: TipoMovimentacao;
  /** Quantidade movimentada, sempre positiva. */
  quantidade: number;
  /** Variação no saldo: positiva em entradas, negativa em saídas. */
  delta: number;
  /** Saldo do produto logo após a movimentação. */
  saldo: number;
  usuarioId: string;
  usuarioNome: string;
  observacao: string;
  data: number;
}

export interface Config {
  empresa: string;
  categorias: string[];
}

export interface Banco {
  versao: number;
  produtos: Produto[];
  movimentacoes: Movimentacao[];
  usuarios: Usuario[];
  config: Config;
}

export type StatusEstoque = 'ok' | 'baixo' | 'zerado';
