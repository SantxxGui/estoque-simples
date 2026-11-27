'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, ErroCliente } from '@/lib/cliente';
import { pode } from '@/lib/permissoes';
import type { Papel } from '@/lib/types';
import { Confirmar } from './Confirmar';
import { BotaoMov } from './Movimentar';
import { useToast } from './Toasts';
import { Icone } from './ui';

export function ProdutoAcoes({ produtoId, nome, papel, temSaldo }: { produtoId: string; nome: string; papel: Papel; temSaldo: boolean }) {
  const [confirmar, setConfirmar] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const router = useRouter();
  const toast = useToast();

  async function excluir() {
    setOcupado(true);
    try {
      await api(`/api/produtos/${produtoId}`, 'DELETE');
      toast('Produto excluído. O histórico continua guardado.');
      router.replace('/produtos');
      router.refresh();
    } catch (e) {
      toast(e instanceof ErroCliente ? e.message : 'Não foi possível excluir.', { erro: true });
      setOcupado(false);
      setConfirmar(false);
    }
  }

  return (
    <div className="acts">
      {pode(papel, 'saida') && temSaldo && <BotaoMov tipo="saida" produtoId={produtoId} className="btn pri"><Icone nome="saida" tam={18} />Saída</BotaoMov>}
      {pode(papel, 'entrada') && <BotaoMov tipo="entrada" produtoId={produtoId}><Icone nome="entrada" tam={18} />Entrada</BotaoMov>}
      {pode(papel, 'ajuste') && <BotaoMov tipo="ajuste" produtoId={produtoId}><Icone nome="ajuste" tam={18} />Ajuste</BotaoMov>}
      {pode(papel, 'produto') && <Link className="btn ghost" href={`/produtos/${produtoId}/editar`}><Icone nome="editar" tam={18} />Editar</Link>}
      {pode(papel, 'excluir') && <button type="button" className="btn ghost danger" onClick={() => setConfirmar(true)}><Icone nome="lixo" tam={18} />Excluir</button>}
      {confirmar && (
        <Confirmar titulo="Excluir produto?" texto={`"${nome}" sai da lista de produtos. O histórico de movimentações continua guardado.`}
          rotulo="Excluir" ocupado={ocupado} onConfirmar={excluir} onCancelar={() => setConfirmar(false)} />
      )}
    </div>
  );
}
