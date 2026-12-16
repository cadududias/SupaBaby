import Icone from "./Icone";

/**
 * Mostra a mensagem de um ErroApi (lib/exemplos/erro.js) sem depender dele: usa `erro.mensagem`.
 * Qualquer outro erro mostra um texto genérico. Também aceita `mensagem` direta.
 * tipo: "erro" (role="alert") ou "aviso" (role="status", para avisos como horarios_ignorados).
 */
export default function MensagemErro({ erro, mensagem, tipo = "erro", aoTentarDeNovo, children, className = "", id }) {
  // Só mostra o texto de um ErroApi (tem `codigo`). Outros erros (TypeError, rede) viram uma frase genérica.
  const texto = mensagem || erro?.mensagem || (erro ? "Algo deu errado. Tente de novo." : null);
  if (!texto && !children) return null;
  const aviso = tipo === "aviso";
  return (
    <div
      id={id}
      className={`sb-mensagem sb-mensagem--${aviso ? "aviso" : "erro"} ${className}`.trim()}
      role={aviso ? "status" : "alert"}
      data-codigo={erro?.codigo || undefined}
    >
      <Icone nome={aviso ? "info" : "alerta"} tamanho={22} />
      <div className="sb-mensagem__corpo">
        {texto && <p>{texto}</p>}
        {children}
        {aoTentarDeNovo && (
          <button type="button" className="sb-botao" onClick={aoTentarDeNovo}>
            Tentar de novo
          </button>
        )}
      </div>
    </div>
  );
}
