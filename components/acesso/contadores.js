// O layout consulta novamente os contadores do perfil após uma ação local.
import { createContext } from "react";

export const ContextoPainel = createContext(null);
export const EVENTO_CONTADORES = "sb:contadores";

export function atualizarContadores() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENTO_CONTADORES));
}
