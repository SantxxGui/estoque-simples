'use client';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { api, ErroCliente } from '@/lib/cliente';
import { DESCRICAO_PAPEIS, PAPEIS } from '@/lib/permissoes';
import type { Papel, UsuarioPublico } from '@/lib/types';
import { Confirmar } from './Confirmar';
import { useToast } from './Toasts';
import { Avatar, Icone } from './ui';

/** Executa uma chamada à API com toast de sucesso/erro e atualiza a tela. */
function useAcao() {
  const router = useRouter();
  const toast = useToast();
  const [ocupado, setOcupado] = useState(false);
  async function executar(fn: () => Promise<unknown>, sucesso: string) {
    setOcupado(true);
    try {
      await fn();
      toast(sucesso);
      router.refresh();
      return true;
    } catch (e) {
      toast(e instanceof ErroCliente ? e.message : 'Algo deu errado.', { erro: true });
      return false;
    } finally {
      setOcupado(false);
    }
  }
  return { ocupado, executar };
}

export function PerfilForm({ usuario }: { usuario: UsuarioPublico }) {
  const [nome, setNome] = useState(usuario.nome);
  const [cargo, setCargo] = useState(usuario.cargo);
  const { ocupado, executar } = useAcao();
  const salvar = (e: FormEvent) => { e.preventDefault(); executar(() => api('/api/perfil', 'PATCH', { nome, cargo }), 'Perfil salvo.'); };
  return (
    <form onSubmit={salvar} style={{ display: 'grid', gap: 14 }}>
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        <Avatar nome={usuario.nome} cor={usuario.cor} tam={56} />
        <div><b>{usuario.nome}</b><span className="sub">{usuario.email}</span></div>
      </div>
      <label className="f">Nome<input className="inp" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" /></label>
      <label className="f">Cargo<input className="inp" value={cargo} onChange={(e) => setCargo(e.target.value)} /></label>
      <div><button className="btn dark" type="submit" disabled={ocupado}>Salvar perfil</button></div>
    </form>
  );
}

export function SenhaForm() {
  const [atual, setAtual] = useState('');
  const [nova, setNova] = useState('');
  const { ocupado, executar } = useAcao();
  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (await executar(() => api('/api/perfil/senha', 'POST', { atual, nova }), 'Senha alterada.')) { setAtual(''); setNova(''); }
  }
  return (
    <form onSubmit={salvar} className="row">
      <label className="f">Senha atual<input className="inp" type="password" value={atual} onChange={(e) => setAtual(e.target.value)} autoComplete="current-password" /></label>
      <label className="f">Nova senha<input className="inp" type="password" value={nova} onChange={(e) => setNova(e.target.value)} autoComplete="new-password" minLength={6} /></label>
      <button className="btn" type="submit" disabled={ocupado || !atual || nova.length < 6}>Trocar senha</button>
    </form>
  );
}

export function Equipe({ usuarios, euId, admin }: { usuarios: UsuarioPublico[]; euId: string; admin: boolean }) {
  const { ocupado, executar } = useAcao();
  const [novo, setNovo] = useState({ nome: '', email: '', cargo: '', papel: 'colaborador' as Papel, senha: '' });
  const [redefinir, setRedefinir] = useState<UsuarioPublico | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});

  async function adicionar(e: FormEvent) {
    e.preventDefault();
    setErros({});
    try {
      await api('/api/usuarios', 'POST', novo);
      setNovo({ nome: '', email: '', cargo: '', papel: 'colaborador', senha: '' });
      await executar(async () => {}, 'Pessoa adicionada à equipe.');
    } catch (err) {
      if (err instanceof ErroCliente) setErros(Object.keys(err.campos).length ? err.campos : { _: err.message });
    }
  }

  return (
    <>
      <ul className="mems">
        {usuarios.map((u) => (
          <li key={u.id} className={`mem${u.ativo ? '' : ' off'}`}>
            <Avatar nome={u.nome} cor={u.cor} tam={40} />
            <div><b>{u.nome}</b>{u.id === euId && <small> (você)</small>}<span className="sub">{u.cargo || '—'} · {u.email}</span></div>
            {admin ? (
              <>
                <select className="sel sm" value={u.papel} disabled={ocupado || u.id === euId} aria-label={`Perfil de ${u.nome}`}
                  onChange={(e) => executar(() => api(`/api/usuarios/${u.id}`, 'PATCH', { papel: e.target.value }), `${u.nome} agora é ${PAPEIS[e.target.value as Papel]}.`)}>
                  {Object.entries(PAPEIS).map(([k, r]) => <option key={k} value={k}>{r}</option>)}
                </select>
                {u.id !== euId && (
                  <>
                    <label className="tog">
                      <input type="checkbox" checked={u.ativo} disabled={ocupado}
                        onChange={(e) => executar(() => api(`/api/usuarios/${u.id}`, 'PATCH', { ativo: e.target.checked }), e.target.checked ? `${u.nome} foi reativado.` : `${u.nome} foi desativado.`)} />
                      Ativo
                    </label>
                    <button type="button" className="btn sm ghost" onClick={() => setRedefinir(u)}>Redefinir senha</button>
                  </>
                )}
              </>
            ) : <span className="tag">{PAPEIS[u.papel]}</span>}
          </li>
        ))}
      </ul>
      {admin && (
        <form onSubmit={adicionar} noValidate style={{ display: 'grid', gap: 12, borderTop: '1px solid var(--line)', paddingTop: 16 }}>
          <h2 style={{ fontSize: 16 }}>Adicionar pessoa</h2>
          <div className="fgrid">
            <label className="f">Nome<input className={`inp${erros.nome ? ' bad' : ''}`} value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} />{erros.nome && <span className="err">{erros.nome}</span>}</label>
            <label className="f">E-mail<input className={`inp${erros.email ? ' bad' : ''}`} type="email" value={novo.email} onChange={(e) => setNovo({ ...novo, email: e.target.value })} />{erros.email && <span className="err">{erros.email}</span>}</label>
            <label className="f">Cargo<input className="inp" value={novo.cargo} onChange={(e) => setNovo({ ...novo, cargo: e.target.value })} /></label>
            <label className="f">Senha inicial<input className={`inp${erros.senha ? ' bad' : ''}`} type="text" value={novo.senha} onChange={(e) => setNovo({ ...novo, senha: e.target.value })} placeholder="Mínimo 6 caracteres" autoComplete="off" />{erros.senha && <span className="err">{erros.senha}</span>}</label>
            <label className="f full">Perfil de acesso
              <select className="sel full" value={novo.papel} onChange={(e) => setNovo({ ...novo, papel: e.target.value as Papel })}>
                {Object.entries(PAPEIS).map(([k, r]) => <option key={k} value={k}>{r} — {DESCRICAO_PAPEIS[k as Papel]}</option>)}
              </select>
            </label>
          </div>
          {erros._ && <p className="err" style={{ margin: 0 }}>{erros._}</p>}
          <div><button className="btn dark" type="submit" disabled={ocupado}><Icone nome="mais" tam={18} />Adicionar à equipe</button></div>
        </form>
      )}
      {redefinir && <RedefinirSenha usuario={redefinir} onFechar={() => setRedefinir(null)} />}
    </>
  );
}

function RedefinirSenha({ usuario, onFechar }: { usuario: UsuarioPublico; onFechar: () => void }) {
  const [senha, setSenha] = useState('');
  const { ocupado, executar } = useAcao();
  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (await executar(() => api(`/api/usuarios/${usuario.id}`, 'PATCH', { novaSenha: senha }), `Senha de ${usuario.nome} redefinida.`)) onFechar();
  }
  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onFechar()}>
      <form className="modal sm" onSubmit={salvar} role="dialog" aria-modal="true">
        <div className="mh"><h2>Redefinir senha</h2><button type="button" className="btn icon ghost" onClick={onFechar} aria-label="Fechar"><Icone nome="fechar" /></button></div>
        <p className="mute" style={{ margin: 0 }}>Defina uma nova senha para {usuario.nome}. Ela pode trocar depois em Configurações.</p>
        <label className="f">Nova senha<input className="inp" value={senha} onChange={(e) => setSenha(e.target.value)} autoFocus autoComplete="off" /></label>
        <div className="mf"><button type="button" className="btn ghost" onClick={onFechar}>Cancelar</button><button type="submit" className="btn dark" disabled={ocupado || senha.length < 6}>Salvar senha</button></div>
      </form>
    </div>
  );
}

export function Categorias({ categorias, uso, podeEditar }: { categorias: string[]; uso: Record<string, number>; podeEditar: boolean }) {
  const [nome, setNome] = useState('');
  const { ocupado, executar } = useAcao();
  async function adicionar(e: FormEvent) {
    e.preventDefault();
    if (await executar(() => api('/api/categorias', 'POST', { nome }), 'Categoria adicionada.')) setNome('');
  }
  return (
    <>
      <div className="cats">
        {categorias.map((c) => (
          <span key={c} className="cat">
            {c} <span>{uso[c] ?? 0}</span>
            {podeEditar && !uso[c] && (
              <button type="button" aria-label={`Remover ${c}`} disabled={ocupado}
                onClick={() => executar(() => api(`/api/categorias?nome=${encodeURIComponent(c)}`, 'DELETE'), 'Categoria removida.')}>
                <Icone nome="fechar" tam={14} />
              </button>
            )}
          </span>
        ))}
      </div>
      {podeEditar && (
        <form onSubmit={adicionar} className="row">
          <label className="f">Nova categoria<input className="inp" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Elétrica" /></label>
          <button className="btn" type="submit" disabled={ocupado || nome.trim().length < 2}><Icone nome="mais" tam={18} />Adicionar</button>
        </form>
      )}
    </>
  );
}

export function Dados({ admin }: { admin: boolean }) {
  const [confirmar, setConfirmar] = useState(false);
  const { ocupado, executar } = useAcao();
  if (!admin) return <p className="note" style={{ margin: 0 }}>Backup e restauração ficam com o administrador.</p>;
  return (
    <>
      <div className="acts">
        <a className="btn" href="/api/backup" download><Icone nome="baixar" tam={18} />Baixar backup (JSON)</a>
        <button type="button" className="btn ghost danger" onClick={() => setConfirmar(true)}>Restaurar dados de exemplo</button>
      </div>
      {confirmar && (
        <Confirmar titulo="Restaurar dados de exemplo?" texto="Todos os produtos, movimentações e usuários serão trocados pelos dados de demonstração. As senhas voltam a ser 123456."
          rotulo="Restaurar" ocupado={ocupado} onCancelar={() => setConfirmar(false)}
          onConfirmar={async () => { await executar(() => api('/api/admin/restaurar', 'POST'), 'Dados de exemplo restaurados.'); setConfirmar(false); }} />
      )}
    </>
  );
}
