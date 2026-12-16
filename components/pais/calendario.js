// Dias da semana, horários e períodos da recorrência e da ausência (docs/05-rotas.md, "Calendário").
import { agora } from "@/lib/exemplos/api";
import { diaSP, horaSP, isoLocalSP } from "@/lib/exemplos/regras-exemplo";
import { dataBR } from "./formatar";

/** Dias de 1 (segunda) a 7 (domingo), como no contrato. */
export const DIAS_SEMANA = [
  { numero: 1, curto: "Seg", longo: "Segunda-feira" },
  { numero: 2, curto: "Ter", longo: "Terça-feira" },
  { numero: 3, curto: "Qua", longo: "Quarta-feira" },
  { numero: 4, curto: "Qui", longo: "Quinta-feira" },
  { numero: 5, curto: "Sex", longo: "Sexta-feira" },
  { numero: 6, curto: "Sáb", longo: "Sábado" },
  { numero: 7, curto: "Dom", longo: "Domingo" },
];
export const DIAS_UTEIS = [1, 2, 3, 4, 5];

/** "2026-12-16T14:00": o valor de um datetime-local, no horário de São Paulo. */
export const localSP = (instante) => `${diaSP(instante)}T${horaSP(instante)}`;

/** Próxima hora cheia depois de agora, no formato do datetime-local. */
export function proximaHoraCheia() {
  const a = agora();
  const cheia = new Date(a.getTime() + 3600 * 1000 - (a.getTime() % 3600000));
  return localSP(cheia);
}

/** Do datetime-local para o instante ISO com fuso (aceita também um ISO que já tenha fuso). */
export const instanteDoCampo = isoLocalSP;

/** "seg, ter e qua": lista os dias da semana por extenso curto. */
export function diasTexto(dias) {
  const nomes = [...dias].sort((a, b) => a - b).map((d) => DIAS_SEMANA[d - 1]?.curto.toLowerCase()).filter(Boolean);
  if (nomes.length === 7) return "todos os dias";
  if (nomes.length === 5 && dias.every((d) => d >= 1 && d <= 5)) return "segunda a sexta";
  if (nomes.length <= 1) return nomes.join("");
  return `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`;
}

/** "16/12 às 08:00" (o dia e a hora de um instante, em São Paulo). */
export const diaHoraTexto = (instante) => `${dataBR(diaSP(instante)).slice(0, 5)} às ${horaSP(instante)}`;

/** "16/12/2026 08:00". */
export const instanteCompleto = (instante) => `${dataBR(diaSP(instante))} ${horaSP(instante)}`;

/** Os dias (AAAA-MM-DD) entre dois instantes, do primeiro ao último, no máximo `limite`. */
export function diasDoPeriodo(inicio, fim, limite = 31) {
  const dias = [];
  const ultimo = diaSP(fim);
  let dia = diaSP(inicio);
  while (dia <= ultimo && dias.length < limite) {
    dias.push(dia);
    const d = new Date(`${dia}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 1);
    dia = d.toISOString().slice(0, 10);
  }
  return dias;
}
