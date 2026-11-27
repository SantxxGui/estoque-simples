import { DIA, inicioDoDia } from './format';
import { gerarHashSenha } from './senha';
import type { Banco, Movimentacao, Papel, Produto, Usuario } from './types';

/** Senha das contas de demonstração. */
export const SENHA_DEMO = '123456';

export const CONTAS_DEMO = [
  { email: 'guilherme@estoque.local', papel: 'admin' as Papel },
  { email: 'carla@estoque.local', papel: 'estoquista' as Papel },
  { email: 'rafael@estoque.local', papel: 'colaborador' as Papel },
];

/**
 * Gera um almoxarifado de exemplo com 26 produtos, 5 pessoas e
 * duas semanas de movimentações coerentes com os saldos atuais.
 */
export function gerarDadosExemplo(agora: number): Banco {
  let s = 20261127;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const sortear = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];

  const pessoas: [string, string, string, string, Papel][] = [
    ['u1', 'Guilherme Damas', 'guilherme@estoque.local', 'Coordenador do almoxarifado', 'admin'],
    ['u2', 'Carla Nogueira', 'carla@estoque.local', 'Auxiliar de almoxarifado', 'estoquista'],
    ['u3', 'Rafael Souza', 'rafael@estoque.local', 'Técnico de TI', 'colaborador'],
    ['u4', 'Juliana Prado', 'juliana@estoque.local', 'Coordenação pedagógica', 'colaborador'],
    ['u5', 'Marcos Lima', 'marcos@estoque.local', 'Serviços gerais', 'colaborador'],
  ];
  const hash = gerarHashSenha(SENHA_DEMO);
  const usuarios: Usuario[] = pessoas.map(([id, nome, email, cargo, papel], i) => ({
    id, nome, email, cargo, papel, ativo: true, cor: i, senhaHash: hash, criadoEm: agora - 60 * DIA,
  }));
  const nomeDe = (id: string) => usuarios.find((u) => u.id === id)!.nome;

  // nome, categoria, unidade, saldo atual, mínimo, custo, local, fornecedor, peso de consumo, lote máx. por saída
  const D: [string, string, string, number, number, number, string, string, number, number][] = [
    ['Papel A4 75 g', 'Escritório', 'resma', 18, 20, 27.9, 'A-01-1', 'Kalunga', 9, 3],
    ['Caneta esferográfica azul', 'Escritório', 'un', 140, 50, 1.2, 'A-01-2', 'Kalunga', 6, 10],
    ['Grampeador de mesa 26/6', 'Escritório', 'un', 6, 2, 34.5, 'A-01-3', 'Kalunga', 1, 1],
    ['Grampos 26/6 (cx 5.000)', 'Escritório', 'cx', 9, 6, 8.9, 'A-01-3', 'Kalunga', 2, 1],
    ['Bloco adesivo 76 × 76 mm', 'Escritório', 'bloco', 32, 20, 6.4, 'A-01-4', 'Kalunga', 3, 4],
    ['Pasta suspensa kraft', 'Escritório', 'un', 45, 30, 2.8, 'A-02-1', 'Kalunga', 2, 5],
    ['Fita adesiva transparente', 'Escritório', 'rolo', 0, 12, 4.5, 'A-02-2', 'Kalunga', 4, 2],
    ['Envelope pardo A4', 'Escritório', 'un', 120, 50, 0.95, 'A-02-3', 'Kalunga', 2, 10],
    ['Detergente neutro 500 ml', 'Limpeza', 'un', 22, 15, 2.69, 'B-01-1', 'Atacadão', 4, 3],
    ['Álcool 70% 1 L', 'Limpeza', 'un', 7, 12, 9.9, 'B-01-2', 'Atacadão', 5, 2],
    ['Papel toalha interfolha', 'Limpeza', 'pct', 14, 10, 18.5, 'B-01-3', 'Atacadão', 5, 2],
    ['Saco de lixo 100 L (pct 100)', 'Limpeza', 'pct', 8, 6, 42, 'B-02-1', 'Atacadão', 2, 1],
    ['Desinfetante 2 L', 'Limpeza', 'un', 11, 8, 7.8, 'B-02-2', 'Atacadão', 3, 2],
    ['Mouse USB óptico', 'Informática', 'un', 9, 5, 24.9, 'C-01-1', 'Pichau', 1, 1],
    ['Teclado USB ABNT2', 'Informática', 'un', 4, 3, 49.9, 'C-01-2', 'Pichau', 1, 1],
    ['Cabo HDMI 2 m', 'Informática', 'un', 12, 4, 19.9, 'C-01-3', 'Pichau', 1, 1],
    ['Toner HP 85A', 'Informática', 'un', 2, 4, 189, 'C-02-1', 'Pichau', 1, 1],
    ['Pen drive 32 GB', 'Informática', 'un', 15, 5, 29.9, 'C-02-2', 'Pichau', 1, 1],
    ['Luva nitrílica (cx 100)', 'EPI', 'cx', 8, 6, 39.9, 'D-01-1', 'Protcap', 3, 1],
    ['Óculos de proteção incolor', 'EPI', 'un', 0, 5, 12.5, 'D-01-2', 'Protcap', 2, 2],
    ['Protetor auricular plug', 'EPI', 'par', 60, 40, 1.9, 'D-01-3', 'Protcap', 3, 6],
    ['Fita isolante 19 mm', 'Ferramentas', 'rolo', 13, 10, 6.9, 'D-02-1', 'Leroy Merlin', 2, 2],
    ['Abraçadeira de nylon 200 mm', 'Ferramentas', 'pct', 7, 4, 14.9, 'D-02-2', 'Leroy Merlin', 1, 1],
    ['Café torrado e moído 500 g', 'Copa', 'pct', 6, 10, 21.9, 'E-01-1', 'Atacadão', 7, 2],
    ['Copo descartável 200 ml (pct 100)', 'Copa', 'pct', 24, 15, 5.5, 'E-01-2', 'Atacadão', 6, 2],
    ['Açúcar refinado 1 kg', 'Copa', 'un', 9, 6, 4.79, 'E-01-3', 'Atacadão', 3, 1],
  ];
  const prefixo: Record<string, string> = { Escritório: 'ESC', Limpeza: 'LIM', Informática: 'INF', EPI: 'EPI', Ferramentas: 'FER', Copa: 'COP' };
  const contagem: Record<string, number> = {};
  const produtos: Produto[] = D.map(([nome, categoria, unidade, quantidade, minimo, custo, localizacao, fornecedor], i) => {
    contagem[categoria] = (contagem[categoria] ?? 0) + 1;
    return {
      id: `p${String(i + 1).padStart(2, '0')}`,
      nome, categoria, unidade, quantidade, minimo, custo, localizacao, fornecedor,
      sku: `${prefixo[categoria]}-${String(contagem[categoria]).padStart(3, '0')}`,
      criadoEm: agora - 45 * DIA,
      atualizadoEm: agora,
    };
  });

  // Eventos dos últimos 14 dias (dias úteis), gerados e depois reconciliados com o saldo atual.
  const pesos: number[] = [];
  D.forEach((d, i) => { for (let k = 0; k < d[8]; k++) pesos.push(i); });
  const quemRetira = ['u3', 'u4', 'u5', 'u3', 'u4', 'u5', 'u2', 'u1'];
  const destino: Record<string, string> = { u1: 'Secretaria', u2: 'Reposição de setor', u3: 'Laboratório de informática', u4: 'Sala dos professores', u5: 'Limpeza do bloco B' };
  type Ev = { i: number; tipo: Movimentacao['tipo']; q: number; delta: number; t: number; por: string; obs?: string; nf?: boolean };
  const ev: Ev[] = [];
  const hoje = inicioDoDia(agora);
  for (let d = 13; d >= 0; d--) {
    const dia = hoje - d * DIA;
    const semana = new Date(dia + 12 * 3_600_000).getUTCDay();
    if (semana === 0 || semana === 6) continue;
    const ini = dia + 7.5 * 3_600_000;
    const fim = d === 0 ? Math.min(agora, dia + 17.5 * 3_600_000) : dia + 17.5 * 3_600_000;
    if (fim <= ini + 1_800_000) continue;
    const k = 4 + Math.floor(rnd() * 5);
    for (let j = 0; j < k; j++) {
      const i = sortear(pesos);
      const q = 1 + Math.floor(rnd() * D[i][9]);
      ev.push({ i, tipo: 'saida', q, delta: -q, t: ini + rnd() * (fim - ini), por: sortear(quemRetira) });
    }
    if (d % 3 === 1) {
      const c = 2 + Math.floor(rnd() * 3);
      for (let j = 0; j < c; j++) {
        const i = sortear(pesos);
        const q = Math.max(D[i][4], D[i][9] * 4);
        ev.push({ i, tipo: 'entrada', q, delta: q, t: ini + rnd() * (fim - ini) * 0.4, por: rnd() < 0.65 ? 'u2' : 'u1', nf: true });
      }
    }
  }
  ev.push({ i: 1, tipo: 'ajuste', q: 6, delta: -6, t: hoje - 5 * DIA + 10 * 3_600_000, por: 'u2', obs: 'Contagem do inventário mensal' });
  ev.sort((a, b) => b.t - a.t);

  const saldo = D.map((d) => d[3]);
  const movimentacoes: Movimentacao[] = [];
  ev.forEach((x, k) => {
    const depois = saldo[x.i];
    if (x.delta > 0 && depois - x.delta < 0) { x.q = depois; x.delta = depois; if (!x.q) return; }
    saldo[x.i] = depois - x.delta;
    const data = Math.floor(x.t);
    movimentacoes.push({
      id: `m${data.toString(36)}${k}`,
      produtoId: produtos[x.i].id,
      produtoNome: produtos[x.i].nome,
      unidade: produtos[x.i].unidade,
      tipo: x.tipo,
      quantidade: x.q,
      delta: x.delta,
      saldo: depois,
      usuarioId: x.por,
      usuarioNome: nomeDe(x.por),
      observacao: x.obs ?? (x.nf ? `NF ${41000 + Math.floor(rnd() * 900)}` : destino[x.por]),
      data,
    });
  });

  return {
    versao: 1,
    produtos,
    movimentacoes,
    usuarios,
    config: { empresa: 'Almoxarifado central', categorias: Object.keys(prefixo) },
  };
}
