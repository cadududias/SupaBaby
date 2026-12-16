"use client";

import { useEffect, useRef, useState } from "react";
import Icone from "./Icone";
import MensagemErro from "./MensagemErro";
import { eventosDeFimDoArrasto, LIMIAR } from "./arrasto";

const PASSO_TECLADO = 0.2;

function prefereMenosMovimento() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Arrastar para confirmar (ação importante do cuidador: atender, dar medicação).
 * - Mouse e toque: arraste o botão até o fim. Soltar antes volta ao começo.
 * - Teclado: Enter ou Espaço confirma, seta para a direita avança 20%, Home volta, Escape cancela.
 * - rotuloAcessivel: nome do botão para leitor de tela (padrão: o rótulo); use quando houver vários na mesma tela.
 * - aoConfirmar: função (pode ser async). Se lançar erro (ErroApi), a mensagem aparece abaixo e o botão volta.
 * - Depois de confirmar, fica no estado "feito" e não pode ser usado de novo (cada horário só é atendido uma vez).
 * - Com prefers-reduced-motion, o botão vai direto ao destino, sem mola nem cutucada.
 */
export default function ConfirmarDeslizando({
  rotulo = "Arraste para confirmar",
  rotuloConfirmado = "Confirmado",
  aoConfirmar,
  desabilitado = false,
  rotuloAcessivel,
}) {
  const trilho = useRef(null);
  const botao = useRef(null);
  const arrasto = useRef(null);
  const [fracao, setFracao] = useState(0);
  const [fase, setFase] = useState("espera"); // espera | arrastando | enviando | feito
  const [solto, setSolto] = useState(false);
  const [erro, setErro] = useState(null);
  const [aviso, setAviso] = useState("");
  const montado = useRef(true);

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  const espaco = () => {
    const t = trilho.current;
    const b = botao.current;
    if (!t || !b) return 1;
    return Math.max(1, t.clientWidth - b.offsetWidth - 12);
  };

  function voltar() {
    arrasto.current = null;
    setSolto(!prefereMenosMovimento());
    setFracao(0);
    setFase("espera");
  }

  async function confirmar() {
    if (fase === "enviando" || fase === "feito" || desabilitado) return;
    setErro(null);
    setSolto(!prefereMenosMovimento());
    setFracao(1);
    setFase("enviando");
    setAviso("Enviando…");
    try {
      await aoConfirmar?.();
      if (!montado.current) return;
      setFase("feito");
      setAviso(rotuloConfirmado);
    } catch (e) {
      if (!montado.current) return;
      setErro(e);
      setAviso("");
      voltar();
    }
  }

  function aoPressionar(e) {
    if (arrasto.current || e.button !== 0 || desabilitado || fase === "enviando" || fase === "feito") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    arrasto.current = { id: e.pointerId, x0: e.clientX, f0: fracao, t0: performance.now() };
    setSolto(false);
    setFase("arrastando");
  }

  function aoMover(e) {
    const a = arrasto.current;
    if (!a || a.id !== e.pointerId) return;
    const dx = e.clientX - a.x0;
    setFracao(Math.min(1, Math.max(0, a.f0 + dx / espaco())));
  }

  // Clique sem arrasto (detail 0: teclado ou leitor de tela com toque duplo) confirma, para quem não consegue arrastar.
  function aoClicar(e) {
    if (e.detail === 0) confirmar();
  }

  function aoTeclar(e) {
    if (desabilitado || fase === "enviando" || fase === "feito") return;
    if (e.key === "Enter" || e.key === " " || e.key === "End") {
      e.preventDefault();
      confirmar();
    } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      const prox = Math.min(1, fracao + PASSO_TECLADO);
      setSolto(!prefereMenosMovimento());
      setFracao(prox);
      if (prox >= LIMIAR) confirmar();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      setSolto(!prefereMenosMovimento());
      setFracao(Math.max(0, fracao - PASSO_TECLADO));
    } else if (e.key === "Home" || e.key === "Escape") {
      e.preventDefault();
      voltar();
    }
  }

  const x = fracao * espaco();
  const classes = [
    "sb-deslizar",
    fase === "arrastando" && "sb-deslizar--arrastando",
    fase === "feito" && "sb-deslizar--feito",
    solto && "sb-deslizar--solto",
    desabilitado && "sb-deslizar--desabilitado",
  ]
    .filter(Boolean)
    .join(" ");
  const feito = fase === "feito";

  return (
    <div className={classes}>
      <div className="sb-deslizar__trilho" ref={trilho}>
        <span className="sb-deslizar__preenchimento" style={{ width: feito ? "100%" : x > 0 ? `${x + 30}px` : 0 }} />
        <span className="sb-deslizar__rotulo">{feito ? rotuloConfirmado : fase === "enviando" ? "Enviando…" : rotulo}</span>
        <button
          ref={botao}
          type="button"
          className="sb-deslizar__botao"
          style={{ transform: feito ? "none" : `translateX(${x}px)` }}
          disabled={desabilitado}
          aria-disabled={feito || desabilitado ? true : undefined}
          aria-label={feito ? rotuloConfirmado : rotuloAcessivel ?? `${rotulo}: arraste ou ative o botão`}
          onPointerDown={aoPressionar}
          onPointerMove={aoMover}
          {...eventosDeFimDoArrasto({ arrasto, espaco, confirmar, voltar })}
          onKeyDown={aoTeclar}
          onClick={aoClicar}
        >
          {fase === "enviando" ? <Icone nome="relogio" tamanho={24} className="sb-giro" /> : <Icone nome={feito ? "visto" : "direita"} tamanho={24} />}
        </button>
        <span className="sb-so-leitor" aria-live="polite">{aviso}</span>
      </div>
      {erro && <MensagemErro erro={erro} />}
    </div>
  );
}
