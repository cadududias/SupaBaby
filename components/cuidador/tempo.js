// Horário local da creche em São Paulo.
import { agora, isoLocalSP } from "@/lib/exemplos/api";
import { isoSP } from "@/lib/exemplos/tempo";

/** "AAAA-MM-DDTHH:mm" de agora, para o valor de um datetime-local. */
export const agoraLocal = () => isoSP(agora()).slice(0, 16);

/** Valor do datetime-local para o instante com fuso que a API espera. */
export const doCampo = (local) => isoLocalSP(local);

/** Instante agora, com fuso (-03:00). */
export const instanteAgora = () => isoSP(agora());
