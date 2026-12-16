import { registrarRotina } from "@/lib/api/rotina.js";
import { exigir, texto } from "@/lib/api/entrada.js";
import { instanteValido } from "@/lib/api/tempo.js";

export async function POST(request, { params }) {
  return registrarRotina(params, request, "alimentacoes", ({ horario, oferecido, aceitacao, mamadeira_ml }) => {
    exigir(instanteValido(horario) && ["tudo", "metade", "recusou"].includes(aceitacao));
    exigir(mamadeira_ml == null || (Number.isSafeInteger(mamadeira_ml) && mamadeira_ml > 0));
    return { horario, oferecido: texto(oferecido, true), aceitacao, mamadeira_ml: mamadeira_ml ?? null };
  });
}
