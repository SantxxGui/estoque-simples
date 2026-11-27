import { z } from 'zod';

const numeroBr = (msg: string) =>
  z.preprocess((v) => (typeof v === 'string' ? Number(v.trim().replace(',', '.')) : v), z.number({ error: msg }).refine(Number.isFinite, msg));

const texto = (max: number) => z.string().trim().max(max, `Máximo de ${max} caracteres.`);

export const esquemaProduto = z.object({
  nome: texto(120).min(2, 'Informe o nome do produto.'),
  sku: texto(30).optional().default(''),
  categoria: texto(60).min(1, 'Informe a categoria.'),
  unidade: texto(12).min(1, 'Informe a unidade.'),
  minimo: numeroBr('Informe o estoque mínimo.').pipe(z.number().min(0, 'O mínimo não pode ser negativo.')),
  custo: numeroBr('Informe o custo.').pipe(z.number().min(0, 'O custo não pode ser negativo.')),
  localizacao: texto(40).optional().default(''),
  fornecedor: texto(80).optional().default(''),
  observacoes: texto(500).optional().default(''),
});

export const esquemaNovoProduto = esquemaProduto.extend({
  quantidadeInicial: numeroBr('Informe o estoque inicial.').pipe(z.number().min(0, 'Use zero ou mais.')).optional().default(0),
});

export const esquemaMovimentacao = z.discriminatedUnion('tipo', [
  z.object({
    tipo: z.literal('saida'),
    produtoId: z.string().min(1),
    quantidade: numeroBr('A quantidade precisa ser maior que zero').pipe(z.number().positive('A quantidade precisa ser maior que zero')),
    observacao: texto(160).optional().default(''),
  }),
  z.object({
    tipo: z.literal('entrada'),
    produtoId: z.string().min(1),
    quantidade: numeroBr('A quantidade precisa ser maior que zero').pipe(z.number().positive('A quantidade precisa ser maior que zero')),
    observacao: texto(160).optional().default(''),
  }),
  z.object({
    tipo: z.literal('ajuste'),
    produtoId: z.string().min(1),
    novoSaldo: numeroBr('Informe a contagem física.').pipe(z.number().min(0, 'O saldo não pode ser negativo.')),
    observacao: texto(160).optional().default(''),
  }),
]);

export const esquemaLogin = z.object({
  email: z.string().trim().toLowerCase().email('E-mail inválido.'),
  senha: z.string().min(1, 'Informe a senha.'),
  lembrar: z.boolean().optional().default(false),
});

export const esquemaUsuario = z.object({
  nome: texto(80).min(2, 'Informe o nome.'),
  email: z.string().trim().toLowerCase().email('E-mail inválido.'),
  cargo: texto(80).optional().default(''),
  papel: z.enum(['admin', 'estoquista', 'colaborador']),
  senha: z.string().min(6, 'A senha precisa de pelo menos 6 caracteres.'),
});

export const esquemaEdicaoUsuario = z.object({
  papel: z.enum(['admin', 'estoquista', 'colaborador']).optional(),
  ativo: z.boolean().optional(),
  novaSenha: z.string().min(6, 'A senha precisa de pelo menos 6 caracteres.').optional(),
});

export const esquemaPerfil = z.object({
  nome: texto(80).min(2, 'Informe seu nome.'),
  cargo: texto(80).optional().default(''),
});

export const esquemaTrocaSenha = z.object({
  atual: z.string().min(1, 'Informe a senha atual.'),
  nova: z.string().min(6, 'A nova senha precisa de pelo menos 6 caracteres.'),
});

export const esquemaCategoria = z.object({ nome: texto(60).min(2, 'Informe o nome da categoria.') });
