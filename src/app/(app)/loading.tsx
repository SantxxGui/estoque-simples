export default function Carregando() {
  return (
    <div aria-busy="true" aria-label="Carregando">
      <div className="skel" style={{ height: 70, width: '55%', marginBottom: 22 }} />
      <div className="skel" style={{ height: 110, marginBottom: 16 }} />
      <div className="skel" style={{ height: 340 }} />
    </div>
  );
}
