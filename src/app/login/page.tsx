import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/LoginForm';
import { Logo } from '@/components/ui';
import { usuarioAtual } from '@/lib/auth';
import { lerBanco, publico } from '@/lib/db';
import { CONTAS_DEMO, SENHA_DEMO } from '@/lib/seed';

export const metadata: Metadata = { title: 'Entrar' };
export const dynamic = 'force-dynamic';

/** Tela de login no layout do protótipo: apresentação em verde à esquerda, formulário à direita. */
export default async function Login({ searchParams }: { searchParams: Promise<{ voltar?: string }> }) {
  if (await usuarioAtual()) redirect('/painel');
  const { voltar } = await searchParams;
  const banco = await lerBanco();
  const demos = CONTAS_DEMO
    .map((c) => banco.usuarios.find((u) => u.email === c.email && u.ativo))
    .filter((u) => u !== undefined)
    .map(publico);
  return (
    <main className="login">
      <section className="lg-intro">
        <span className="brand claro"><Logo /></span>
        <div className="lg-copy">
          <p className="eyebrow">CONTROLE QUE CABE NA ROTINA</p>
          <p className="display">Seu estoque organizado, sem complicação.</p>
          <p>Acompanhe produtos, movimentações e relatórios em um único lugar.</p>
        </div>
        <span className="lg-foot">{banco.config.empresa}</span>
      </section>
      <section className="lg-panel">
        <div className="lg-card">
          <span className="brand mobile-brand"><Logo /></span>
          <div>
            <h1>Bem-vindo de volta</h1>
            <p className="lead">Entre com seus dados para acessar o painel.</p>
          </div>
          <LoginForm voltar={voltar?.startsWith('/') && !voltar.startsWith('//') ? voltar : '/painel'} demos={demos} senhaDemo={SENHA_DEMO} />
        </div>
      </section>
    </main>
  );
}
