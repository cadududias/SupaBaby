import { listarNecessidades } from "@/lib/exemplos/api";
import { ms } from "@/lib/exemplos/regras-exemplo";
import { diasDoPeriodo } from "./calendario";

/**
 * Quantas necessidades pendentes da criança caem dentro de [inicio, fim) e ficam suspensas pela ausência.
 * A suspensão vale por horário: inicio <= horário < fim (docs/02-jornada-e-fluxo.md, seção 10).
 * Só conta o que já existe na agenda (até 31 dias do período); as repetições geradas depois também caem na regra.
 */
export async function contarSuspensas(criancaId, inicio, fim) {
  const listas = await Promise.all(diasDoPeriodo(inicio, fim).map((dia) => listarNecessidades(criancaId, dia)));
  return listas
    .flat()
    .filter((n) => n.situacao === "pendente" && ms(inicio) <= ms(n.previsto_para) && ms(n.previsto_para) < ms(fim)).length;
}

export const textoSuspensas = (n) =>
  n === 0
    ? "Nenhuma necessidade pendente cai neste período."
    : n === 1
      ? "1 necessidade pendente fica suspensa neste período."
      : `${n} necessidades pendentes ficam suspensas neste período.`;
