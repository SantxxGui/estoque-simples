'use client';
import { useEffect, useRef } from 'react';

export function Confirmar({ titulo, texto, rotulo, ocupado, onConfirmar, onCancelar }: {
  titulo: string; texto: string; rotulo: string; ocupado?: boolean; onConfirmar: () => void; onCancelar: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    ref.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onCancelar();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onCancelar]);
  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onCancelar()}>
      <div className="modal sm" role="alertdialog" aria-modal="true" aria-labelledby="cf-t">
        <div className="mh"><h2 id="cf-t">{titulo}</h2></div>
        <p className="mute" style={{ margin: 0 }}>{texto}</p>
        <div className="mf">
          <button type="button" className="btn ghost" onClick={onCancelar}>Cancelar</button>
          <button type="button" className="btn pri" ref={ref} disabled={ocupado} onClick={onConfirmar}>{ocupado ? 'Aguarde…' : rotulo}</button>
        </div>
      </div>
    </div>
  );
}
