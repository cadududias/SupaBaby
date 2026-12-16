"use client";

import { useId } from "react";

/** Régua de quantidade em ml, em passos de 10 (04-layout, "Mamadeira / leite materno"). 0 é "sem quantidade". */
export default function ReguaMl({ valor, aoMudar, maximo = 300 }) {
  const id = useId();
  const texto = valor > 0 ? `${valor} ml` : "Sem quantidade";
  return (
    <div className="sb-regua">
      <label htmlFor={id} className="sb-regua__rotulo">
        <span>Quantidade (opcional)</span>
        <output htmlFor={id} className="sb-regua__valor">{texto}</output>
      </label>
      <input
        id={id} type="range" min={0} max={maximo} step={10} value={valor} className="sb-regua__barra"
        onChange={(e) => aoMudar(Number(e.target.value))} aria-valuetext={texto}
      />
      <div className="sb-regua__marcas" aria-hidden="true">
        <span>0</span><span>{maximo / 2} ml</span><span>{maximo} ml</span>
      </div>
    </div>
  );
}
