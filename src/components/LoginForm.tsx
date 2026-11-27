'use client';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { api, ErroCliente } from '@/lib/cliente';
import { PAPEIS } from '@/lib/permissoes';
import type { UsuarioPublico } from '@/lib/types';
import { Avatar, Icone } from './ui';

export function LoginForm({ voltar, demos, senhaDemo }: { voltar: string; demos: UsuarioPublico[]; senhaDemo: string }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [lembrar, setLembrar] = useState(true);
  const [esqueci, setEsqueci] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function entrar(em: string, se: string) {
    setEnviando(true);
    setErro('');
    try {
      await api('/api/auth/login', 'POST', { email: em, senha: se, lembrar });
      router.replace(voltar);
      router.refresh();
    } catch (e) {
      setErro(e instanceof ErroCliente ? e.message : 'Não foi possível entrar.');
      setEnviando(false);
    }
  }

  const enviar = (e: FormEvent) => { e.preventDefault(); entrar(email, senha); };

  return (
    <>
      <form onSubmit={enviar} noValidate>
        <label className="f">E-mail
          <input className={`inp${erro ? ' bad' : ''}`} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@empresa.com" required />
        </label>
        <label className="f">Senha
          <input className={`inp${erro ? ' bad' : ''}`} type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
        </label>
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <label className="tog" style={{ flex: '0 0 auto' }}><input type="checkbox" checked={lembrar} onChange={(e) => setLembrar(e.target.checked)} />Lembrar de mim</label>
          <button type="button" className="btn ghost sm" style={{ flex: '0 0 auto' }} onClick={() => setEsqueci((v) => !v)}>Esqueci minha senha</button>
        </div>
        {esqueci && <p className="note" role="status" style={{ margin: 0 }}>Peça uma nova senha ao administrador. Ele redefine em <b>Configurações → Usuários</b>.</p>}
        {erro && <p className="err" role="alert" style={{ margin: 0 }}>{erro}</p>}
        <button className="btn dark go" type="submit" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar no sistema'}</button>
      </form>
      {demos.length > 0 && (
        <div className="demo">
          <p>Contas de demonstração (senha <b>{senhaDemo}</b>). Toque para entrar:</p>
          <div className="demo-list">
            {demos.map((u) => (
              <button key={u.id} type="button" className="person" disabled={enviando} onClick={() => { setEmail(u.email); setSenha(senhaDemo); entrar(u.email, senhaDemo); }}>
                <Avatar nome={u.nome} cor={u.cor} tam={40} />
                <div><b>{u.nome}</b><span className="sub">{PAPEIS[u.papel]} · {u.email}</span></div>
                <Icone nome="seta" />
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
