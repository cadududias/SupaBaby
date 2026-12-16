// Horário dos registros do cuidador: sempre o relógio de exemplo, em São Paulo.
import { agora } from "@/lib/exemplos/api";
import { isoLocalSP } from "@/lib/exemplos/api";
import { isoSP } from "@/lib/exemplos/regras-exemplo";

/** "AAAA-MM-DDTHH:mm" de agora, para o valor de um datetime-local. */
export const agoraLocal = () => isoSP(agora()).slice(0, 16);

/** Valor do datetime-local para o instante com fuso que a API espera. */
export const doCampo = (local) => isoLocalSP(local);

/** Instante agora, com fuso (-03:00). */
export const instanteAgora = () => isoSP(agora());
