import { temHumorOuAtividade } from "@/lib/regras.js";
import { registrarRotina } from "@/lib/api/rotina.js";
import { exigir, texto } from "@/lib/api/entrada.js";
import { instanteValido } from "@/lib/api/tempo.js";

export async function POST(request, { params }) {
  return registrarRotina(params, request, "humor_atividades", dados => {
    const humor = texto(dados.humor);
    const atividades = texto(dados.atividades);
    exigir(instanteValido(dados.horario));
    exigir(!humor || ["feliz", "tranquilo", "choroso", "irritado", "sonolento"].includes(humor));
    exigir(temHumorOuAtividade(humor, atividades), "HUMOR_OU_ATIVIDADE");
    return { horario: dados.horario, humor, atividades };
  });
}
