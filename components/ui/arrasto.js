export const LIMIAR = 0.8;

// Consome o gesto uma única vez. Só a soltura voluntária avalia distância e velocidade.
export function eventosDeFimDoArrasto({ arrasto, espaco, confirmar, voltar }) {
  function consumir(e) {
    const gesto = arrasto.current;
    if (!gesto || gesto.id !== e.pointerId) return;
    arrasto.current = null;
    return gesto;
  }

  function cancelar(e) {
    if (consumir(e)) voltar();
  }

  function soltar(e) {
    const gesto = consumir(e);
    if (!gesto) return;
    // Usa a posição final do ponteiro mesmo se o último render ainda não chegou.
    const dx = e.clientX - gesto.x0;
    const fracao = gesto.f0 + dx / espaco();
    const velocidade = dx * 1000 / Math.max(1, performance.now() - gesto.t0);
    if (fracao >= LIMIAR || (velocidade >= 700 && fracao >= 0.5)) confirmar();
    else voltar();
  }

  return { onPointerUp: soltar, onPointerCancel: cancelar, onLostPointerCapture: cancelar };
}
