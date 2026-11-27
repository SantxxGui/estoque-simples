import { AppShell } from '@/components/AppShell';
import { exigirUsuario } from '@/lib/auth';
import { lerBanco } from '@/lib/db';
import { precisaRepor } from '@/lib/estoque';

export const dynamic = 'force-dynamic';

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const usuario = await exigirUsuario();
  const banco = await lerBanco();
  const produtos = banco.produtos
    .map(({ id, nome, sku, quantidade, minimo, unidade, localizacao, categoria }) => ({ id, nome, sku, quantidade, minimo, unidade, localizacao, categoria }))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const recentes = [...new Set([...banco.movimentacoes].sort((a, b) => b.data - a.data).slice(0, 60).map((m) => m.produtoId))]
    .filter((id) => produtos.some((p) => p.id === id));
  return (
    <AppShell usuario={usuario} alertas={banco.produtos.filter(precisaRepor).length} produtos={produtos} recentes={recentes}>
      {children}
    </AppShell>
  );
}
