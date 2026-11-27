'use client';
import { useState } from 'react';
import { Icone } from './ui';

export function BotaoCopiar({ url, rotulo }: { url: string; rotulo: string }) {
  const [estado, setEstado] = useState<'' | 'ok' | 'erro'>('');
  async function copiar() {
    try {
      const t = await (await fetch(url)).text();
      await navigator.clipboard.writeText(t);
      setEstado('ok');
    } catch {
      setEstado('erro');
    }
    setTimeout(() => setEstado(''), 2500);
  }
  return (
    <span className="acts">
      <button type="button" className="btn sm" onClick={copiar}><Icone nome="copiar" tam={16} />{estado === 'ok' ? 'Copiado!' : estado === 'erro' ? 'Não deu para copiar' : rotulo}</button>
      <a className="btn sm" href={url} download><Icone nome="baixar" tam={16} />Baixar .txt</a>
    </span>
  );
}
