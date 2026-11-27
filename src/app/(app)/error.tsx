'use client';
import { Vazio } from '@/components/ui';

export default function Erro({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="center">
      <Vazio titulo="Algo deu errado" texto="Não foi possível carregar esta tela.">
        <button type="button" className="btn dark" style={{ marginTop: 10 }} onClick={reset}>Tentar de novo</button>
      </Vazio>
    </div>
  );
}
