"use client";

import { useRef } from "react";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import { DIAS_SEMANA } from "./calendario";

const MAXIMO_HORARIOS = 8;

/** Horários, dias da semana em pílulas, data inicial e data final opcional (RF17). Controlado pelo formulário. */
export default function CamposRepeticao({ horarios, dias, dataInicio, dataFim, aoMudar }) {
  const lista = useRef(null);
  const focarHorario = (i) => setTimeout(() => lista.current?.querySelectorAll("input")[i]?.focus(), 0);
  const mudarHorario = (i, v) => aoMudar({ horarios: horarios.map((h, n) => (n === i ? v : h)) });
  const alternarDia = (numero) =>
    aoMudar({ dias: dias.includes(numero) ? dias.filter((d) => d !== numero) : [...dias, numero].sort((a, b) => a - b) });

  return (
    <>
      <fieldset className="sb-conjunto">
        <legend>Horários de cada dia</legend>
        <ul className="sb-horarios" ref={lista}>
          {horarios.map((h, i) => (
            <li key={i} className="sb-horarios__linha">
              <label>
                <span className="sb-so-leitor">Horário {i + 1}</span>
                <input type="time" name={`horario-${i + 1}`} required value={h} onChange={(e) => mudarHorario(i, e.target.value)} />
              </label>
              {horarios.length > 1 && (
                <BotaoAdesivo variante="discreto" icone="fechar" aria-label={`Tirar o horário ${i + 1}`} onClick={() => { aoMudar({ horarios: horarios.filter((_, n) => n !== i) }); focarHorario(Math.max(0, i - 1)); }}>
                  <span className="sb-so-leitor">Tirar</span>
                </BotaoAdesivo>
              )}
            </li>
          ))}
        </ul>
        {horarios.length < MAXIMO_HORARIOS && (
          <BotaoAdesivo icone="mais" onClick={() => { aoMudar({ horarios: [...horarios, ""] }); focarHorario(horarios.length); }}>Adicionar horário</BotaoAdesivo>
        )}
      </fieldset>

      <fieldset className="sb-conjunto">
        <legend>Dias da semana</legend>
        <div className="sb-grupo sb-dias">
          {DIAS_SEMANA.map((d) => (
            <BotaoAdesivo key={d.numero} selecionado={dias.includes(d.numero)} aria-label={d.longo} onClick={() => alternarDia(d.numero)}>
              {d.curto}
            </BotaoAdesivo>
          ))}
        </div>
      </fieldset>

      <div className="sb-duas-colunas">
        <label>
          Começa em
          <input type="date" name="data_inicio" required value={dataInicio} onChange={(e) => aoMudar({ dataInicio: e.target.value })} />
        </label>
        <label>
          Termina em (opcional)
          <input type="date" name="data_fim" value={dataFim} onChange={(e) => aoMudar({ dataFim: e.target.value })} />
        </label>
      </div>
    </>
  );
}
