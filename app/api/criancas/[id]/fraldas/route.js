import { registrarRotina } from "@/lib/api/rotina.js";
import { exigir, texto } from "@/lib/api/entrada.js";
import { instanteValido } from "@/lib/api/tempo.js";

export async function POST(request, { params }) {
  return registrarRotina(params, request, "trocas_fralda", ({ horario, tipo, consistencia }) => {
    exigir(instanteValido(horario) && ["xixi", "coco"].includes(tipo));
    return { horario, tipo, consistencia: texto(consistencia) };
  });
}
