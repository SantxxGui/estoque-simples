/** Chamadas à API a partir do navegador, com mensagens de erro em português. */
export class ErroCliente extends Error {
  constructor(message: string, public status: number, public campos: Record<string, string> = {}) {
    super(message);
  }
}

export async function api<T = unknown>(url: string, metodo: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET', corpo?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: metodo,
      headers: corpo === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
  } catch {
    throw new ErroCliente('Sem conexão com o servidor. Nada foi alterado; tente novamente.', 0);
  }
  const dados = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !url.startsWith('/api/auth') && typeof window !== 'undefined') {
      window.location.href = `/login?voltar=${encodeURIComponent(window.location.pathname + window.location.search)}`;
    }
    const msg = res.status >= 500 ? 'Não foi possível salvar. Nada foi alterado; tente novamente.' : dados?.erro ?? 'Algo deu errado.';
    throw new ErroCliente(msg, res.status, dados?.campos ?? {});
  }
  return dados as T;
}
