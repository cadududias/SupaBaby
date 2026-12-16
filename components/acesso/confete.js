// Confete leve ao enviar o pedido de cadastro. Sem confete com prefers-reduced-motion (o visto continua).
const CORES = ["#C03448", "#FFC04A", "#FFD8CB", "#26806B", "#418FCF"];

export function soltarConfete(origem) {
  if (typeof window === "undefined" || !origem) return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const caixa = origem.getBoundingClientRect();
  const x0 = caixa.left + caixa.width / 2;
  const y0 = caixa.top + caixa.height / 2;
  for (let i = 0; i < 18; i++) {
    const peca = document.createElement("span");
    peca.setAttribute("aria-hidden", "true");
    Object.assign(peca.style, {
      position: "fixed", left: `${x0}px`, top: `${y0}px`, width: "8px", height: "12px", borderRadius: "2px",
      background: CORES[i % CORES.length], pointerEvents: "none", zIndex: 50,
    });
    document.body.appendChild(peca);
    const dx = (Math.random() - 0.5) * 240;
    const dy = -60 - Math.random() * 120;
    const giro = (Math.random() - 0.5) * 720;
    const anima = peca.animate(
      [
        { transform: "translate(0,0) rotate(0)", opacity: 1 },
        { transform: `translate(${dx}px,${dy}px) rotate(${giro / 2}deg)`, opacity: 1, offset: 0.4 },
        { transform: `translate(${dx * 1.2}px,${dy + 180}px) rotate(${giro}deg)`, opacity: 0 },
      ],
      { duration: 900 + Math.random() * 300, easing: "cubic-bezier(.16,1,.3,1)" },
    );
    anima.onfinish = () => peca.remove();
  }
}
