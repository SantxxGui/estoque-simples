import Link from 'next/link';
import { Vazio } from '@/components/ui';

export default function NaoEncontrado() {
  return (
    <div className="center">
      <Vazio titulo="Página não encontrada" texto="O endereço não existe ou o item foi excluído.">
        <Link className="btn dark" href="/painel" style={{ marginTop: 10 }}>Voltar ao painel</Link>
      </Vazio>
    </div>
  );
}
