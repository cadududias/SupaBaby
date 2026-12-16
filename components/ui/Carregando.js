/** Estado de carregamento. O texto fica sempre visível, até com movimento reduzido. */
export default function Carregando({ rotulo = "Carregando…", bloco = false }) {
  return (
    <div className={`sb-carregando${bloco ? " sb-carregando--bloco" : ""}`} role="status" aria-live="polite">
      <span className="sb-pontos" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span>{rotulo}</span>
    </div>
  );
}
