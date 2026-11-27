import type { Metadata } from 'next';
import { Categorias, Dados, Equipe, PerfilForm, SenhaForm } from '@/components/Configuracoes';
import { exigirUsuario } from '@/lib/auth';
import { lerBanco, publico } from '@/lib/db';
import { DESCRICAO_PAPEIS, PAPEIS, pode } from '@/lib/permissoes';
import type { Papel } from '@/lib/types';

export const metadata: Metadata = { title: 'Configurações' };

export default async function Configuracoes() {
  const usuario = await exigirUsuario();
  const banco = await lerBanco();
  const admin = pode(usuario.papel, 'equipe');
  const uso: Record<string, number> = {};
  for (const p of banco.produtos) uso[p.categoria] = (uso[p.categoria] ?? 0) + 1;
  const categorias = [...new Set([...banco.config.categorias, ...Object.keys(uso)])].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const usuarios = banco.usuarios.map(publico).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  return (
    <>
      <div className="head"><div><p className="kick">Conta, usuários e dados</p><h1>Configurações</h1></div></div>
      <div className="cfg">
        <div className="col">
          <section className="panel">
            <div className="ph"><h2>Meu perfil</h2><span>{PAPEIS[usuario.papel]}</span></div>
            <PerfilForm usuario={usuario} />
          </section>
          <section className="panel">
            <div className="ph"><h2>Senha</h2></div>
            <SenhaForm />
          </section>
          <section className="panel">
            <div className="ph"><h2>Categorias</h2><span>{categorias.length}</span></div>
            <Categorias categorias={categorias} uso={uso} podeEditar={pode(usuario.papel, 'categorias')} />
          </section>
          <section className="panel">
            <div className="ph"><h2>Atalhos de teclado</h2></div>
            <dl className="keys">
              <dt><kbd>Ctrl K</kbd></dt><dd>Baixa rápida de qualquer tela (⌘ K no Mac)</dd>
              <dt><kbd>/</kbd></dt><dd>Buscar produtos</dd>
              <dt><kbd>N</kbd></dt><dd>Novo produto</dd>
              <dt><kbd>Esc</kbd></dt><dd>Fechar janela</dd>
            </dl>
          </section>
        </div>
        <div className="col">
          <section className="panel">
            <div className="ph"><h2>Usuários</h2><span>{usuarios.filter((u) => u.ativo).length} ativos</span></div>
            <Equipe usuarios={usuarios} euId={usuario.id} admin={admin} />
            <dl className="keys" style={{ marginTop: 16, fontSize: 14 }}>
              {(Object.keys(PAPEIS) as Papel[]).map((k) => (
                <div key={k} style={{ display: 'contents' }}><dt><b>{PAPEIS[k]}</b></dt><dd>{DESCRICAO_PAPEIS[k]}</dd></div>
              ))}
            </dl>
          </section>
          <section className="panel">
            <div className="ph"><h2>Dados</h2><span className="sync"><i />Servidor</span></div>
            <p className="note">Os dados ficam no servidor, em <code>data/db.json</code>. {banco.produtos.length} produtos · {banco.movimentacoes.length} movimentações · {banco.usuarios.length} pessoas.</p>
            <Dados admin={pode(usuario.papel, 'admin')} />
          </section>
        </div>
      </div>
    </>
  );
}
