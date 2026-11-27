'use client';
import { Icone } from './ui';

/** Abre a janela de impressão do navegador; escolha "Salvar como PDF". */
export function BotaoImprimir({ rotulo = 'Exportar PDF' }: { rotulo?: string }) {
  return <button type="button" className="btn dark sm" onClick={() => window.print()}><Icone nome="baixar" tam={16} />{rotulo}</button>;
}
