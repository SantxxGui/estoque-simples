import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { ErroApi } from './auth';

/** Envolve um handler de rota: converte erros em respostas JSON padronizadas. */
export function rota<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      if (e instanceof ErroApi) return NextResponse.json({ erro: e.message }, { status: e.status });
      if (e instanceof ZodError) {
        const campos: Record<string, string> = {};
        for (const i of e.issues) campos[i.path.join('.') || '_'] ??= i.message;
        return NextResponse.json({ erro: Object.values(campos)[0] ?? 'Dados inválidos.', campos }, { status: 422 });
      }
      console.error(e);
      return NextResponse.json({ erro: 'Erro interno no servidor.' }, { status: 500 });
    }
  };
}

export const ok = <T,>(dados: T, status = 200) => NextResponse.json(dados, { status });

export async function corpo(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ErroApi(400, 'Corpo da requisição inválido.');
  }
}
