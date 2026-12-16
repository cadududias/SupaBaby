// Avisa a barra lateral da coordenação para recontar pedidos pendentes e crianças sem turma.
// As telas chamam depois de aprovar, recusar ou enturmar.
export const EVENTO_CONTADORES = "sb:contadores";

export function atualizarContadores() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENTO_CONTADORES));
}
