'use client';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

type Toast = { id: number; texto: string; erro?: boolean; acao?: { rotulo: string; fn: () => void } };
type Ctx = (texto: string, opcoes?: { erro?: boolean; acao?: Toast['acao'] }) => void;

const ToastCtx = createContext<Ctx>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [lista, setLista] = useState<Toast[]>([]);
  const seq = useRef(0);
  const remover = (id: number) => setLista((l) => l.filter((t) => t.id !== id));
  const mostrar = useCallback<Ctx>((texto, opcoes = {}) => {
    const id = ++seq.current;
    setLista((l) => [...l.slice(-2), { id, texto, ...opcoes }]);
    setTimeout(() => remover(id), opcoes.acao ? 8000 : 4500);
  }, []);
  return (
    <ToastCtx.Provider value={mostrar}>
      {children}
      <div className="toasts" aria-live="polite">
        {lista.map((t) => (
          <div key={t.id} className={`toast${t.erro ? ' erro' : ''}`}>
            <span>{t.texto}</span>
            {t.acao && (
              <button type="button" onClick={() => { remover(t.id); t.acao!.fn(); }}>
                {t.acao.rotulo}
              </button>
            )}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
