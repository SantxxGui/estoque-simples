import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/LoginForm';
import { Logo, Prateleira } from '@/components/ui';
import { usuarioAtual } from '@/lib/auth';
import { lerBanco, publico } from '@/lib/db';
import { CONTAS_DEMO, SENHA_DEMO } from '@/lib/seed';

export const metadata: Metadata = { title: 'Entrar' };
export const dynamic = 'force-dynamic';

export default async function Login({ searchParams }: { searchParams: Promise<{ voltar?: string }> }) {
  if (await usuarioAtual()) redirect('/painel');
  const { voltar } = await searchParams;
  const banco = await lerBanco();
  const demos = CONTAS_DEMO
    .map((c) => banco.usuarios.find((u) => u.email === c.email && u.ativo))
    .filter((u) => u !== undefined)
    .map(publico);
  return (
    <div className="login">
      <section className="lg-art">
        <span className="brand"><Logo />Estoque Simples</span>
        <Prateleira />
        <p>Entradas, saídas e reposição do almoxarifado num só lugar. Cada retirada fica registrada com nome, hora e saldo.</p>
      </section>
      <section className="lg-form">
        <p className="kick">{banco.config.empresa}</p>
        <h1>Bem-vindo de volta</h1>
        <p className="mute" style={{ margin: 0 }}>Entre com seus dados para acessar o painel.</p>
        <LoginForm voltar={voltar?.startsWith('/') && !voltar.startsWith('//') ? voltar : '/painel'} demos={demos} senhaDemo={SENHA_DEMO} />
      </section>
    </div>
  );
}
