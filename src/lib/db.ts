/**
 * Camada de dados (repositório).
 *
 * Os dados ficam em `data/db.json`. Na primeira execução o arquivo é criado
 * com os dados de exemplo. Toda escrita passa por uma fila e é gravada de
 * forma atômica (arquivo temporário + rename), então não corrompe o banco.
 *
 * Para trocar por PostgreSQL/Prisma depois, basta reimplementar as funções
 * `lerBanco` e `transacao` mantendo a mesma interface.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { gerarDadosExemplo } from './seed';
import type { Banco, Usuario, UsuarioPublico } from './types';

const PASTA = path.join(process.cwd(), 'data');
const ARQUIVO = path.join(PASTA, 'db.json');

// A fila fica no globalThis para ser compartilhada entre as rotas no modo dev.
const g = globalThis as unknown as { __estoqueFila?: Promise<unknown> };

async function gravar(banco: Banco) {
  await fs.mkdir(PASTA, { recursive: true });
  const tmp = `${ARQUIVO}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(banco, null, 2), 'utf8');
  await fs.rename(tmp, ARQUIVO);
}

export async function lerBanco(): Promise<Banco> {
  try {
    const texto = await fs.readFile(ARQUIVO, 'utf8');
    return JSON.parse(texto) as Banco;
  } catch (e: unknown) {
    if ((e as NodeJS.ErrnoException)?.code !== 'ENOENT') throw e;
    const banco = gerarDadosExemplo(Date.now());
    await gravar(banco);
    return banco;
  }
}

/** Executa `fn` com o banco atual e grava o resultado. Escritas são serializadas. */
export function transacao<T>(fn: (banco: Banco) => T | Promise<T>): Promise<T> {
  const anterior = g.__estoqueFila ?? Promise.resolve();
  const atual = anterior.catch(() => undefined).then(async () => {
    const banco = await lerBanco();
    const resultado = await fn(banco);
    await gravar(banco);
    return resultado;
  });
  g.__estoqueFila = atual;
  return atual;
}

/** Recria o banco com os dados de exemplo. */
export function restaurarExemplo() {
  return transacao((banco) => {
    const novo = gerarDadosExemplo(Date.now());
    Object.assign(banco, novo);
  });
}

export const publico = ({ senhaHash: _s, ...u }: Usuario): UsuarioPublico => u;

export function novoId(prefixo: string) {
  return prefixo + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
