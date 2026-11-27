'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { PAPEIS, pode } from '@/lib/permissoes';
import type { UsuarioPublico } from '@/lib/types';
import { MovProvider, useMovimentar, type ProdutoResumo } from './Movimentar';
import { ToastProvider } from './Toasts';
import { Avatar, Icone, Logo, type NomeIcone } from './ui';

// Mesma navegação do protótipo de baixa fidelidade (Visão geral, Produtos, Novo item, Relatórios) + Movimentações e Configurações.
const NAV: { href: string; rotulo: string; curto: string; icone: NomeIcone; soDesktop?: boolean }[] = [
  { href: '/painel', rotulo: 'Visão geral', curto: 'Início', icone: 'painel' },
  { href: '/produtos', rotulo: 'Produtos', curto: 'Produtos', icone: 'produtos' },
  { href: '/produtos/novo', rotulo: 'Novo item', curto: 'Novo', icone: 'mais', soDesktop: true },
  { href: '/movimentacoes', rotulo: 'Movimentações', curto: 'Histórico', icone: 'movs' },
  { href: '/relatorios', rotulo: 'Relatórios', curto: 'Relatórios', icone: 'relatorios' },
  { href: '/configuracoes', rotulo: 'Configurações', curto: 'Ajustes', icone: 'config' },
];

type Props = { usuario: UsuarioPublico; alertas: number; produtos: ProdutoResumo[]; recentes: string[]; children: ReactNode };

export function AppShell(props: Props) {
  return (
    <ToastProvider>
      <MovProvider produtos={props.produtos} recentes={props.recentes} papel={props.usuario.papel}>
        <Estrutura {...props} />
      </MovProvider>
    </ToastProvider>
  );
}

function Estrutura({ usuario, alertas, children }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const { abrir } = useMovimentar();
  const [saindo, setSaindo] = useState(false);
  const [mac, setMac] = useState(false);
  const podeBaixa = pode(usuario.papel, 'saida');
  const ativo = (href: string) =>
    href === '/produtos' ? pathname === href || (pathname.startsWith('/produtos/') && pathname !== '/produtos/novo') : pathname === href || pathname.startsWith(href + '/');
  const menu = NAV.filter((n) => n.href !== '/produtos/novo' || pode(usuario.papel, 'produto'));

  useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.userAgent)), []);

  // atalhos: "/" busca produtos, "N" novo produto
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName) || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.scrim')) return;
      if (e.key === '/') { e.preventDefault(); router.push('/produtos?buscar=1'); }
      else if (e.key.toLowerCase() === 'n' && pode(usuario.papel, 'produto')) { e.preventDefault(); router.push('/produtos/novo'); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [router, usuario.papel]);

  async function sair() {
    setSaindo(true);
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    router.replace('/login');
    router.refresh();
  }

  return (
    <div className="app">
      <aside className="side">
        <Link className="brand" href="/painel"><Logo /><span>Estoque Simples</span></Link>
        {podeBaixa && (
          <button type="button" className="btn pri" onClick={() => abrir('saida')}>
            <Icone nome="saida" tam={18} />Baixa rápida<kbd>{mac ? '⌘' : 'Ctrl'} K</kbd>
          </button>
        )}
        <nav className="nav" aria-label="Seções">
          {menu.map((n) => (
            <Link key={n.href} href={n.href} aria-current={ativo(n.href) ? 'page' : undefined}>
              <Icone nome={n.icone} /><span>{n.rotulo}</span>
              {n.href === '/produtos' && alertas > 0 && <em title="Itens para repor">{alertas}</em>}
            </Link>
          ))}
        </nav>
        <div className="side-foot">
          <span className="sync"><i />Dados salvos no servidor</span>
          <div className="who">
            <Avatar nome={usuario.nome} cor={usuario.cor} tam={36} />
            <div>{usuario.nome}<span className="sub">{PAPEIS[usuario.papel]}</span></div>
            <button type="button" className="btn icon ghost sm" onClick={sair} disabled={saindo} title="Sair" aria-label="Sair"><Icone nome="sair" tam={18} /></button>
          </div>
        </div>
      </aside>
      <header className="topbar">
        <Link className="brand" href="/painel"><Logo /><span>Estoque Simples</span></Link>
        <Link className="me" href="/configuracoes" aria-label="Meu perfil"><Avatar nome={usuario.nome} cor={usuario.cor} tam={34} /></Link>
      </header>
      <main>{children}</main>
      <nav className="bnav" aria-label="Seções">
        {NAV.filter((n) => !n.soDesktop).map((n) => (
          <Link key={n.href} href={n.href} aria-current={ativo(n.href) ? 'page' : undefined}>
            <Icone nome={n.icone} tam={22} /><span>{n.curto}</span>
          </Link>
        ))}
      </nav>
      {podeBaixa && (
        <button type="button" className="btn pri fab" onClick={() => abrir('saida')}><Icone nome="saida" />Baixa</button>
      )}
    </div>
  );
}
