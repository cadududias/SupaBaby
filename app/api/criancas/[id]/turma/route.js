import { comSessao } from "@/lib/api/sessao.js";
import { corpo, exigir, numeroId } from "@/lib/api/entrada.js";
import { buscarUm } from "@/lib/api/erros-banco.js";
import { ok } from "@/lib/api/respostas.js";

export async function PATCH(request, { params }) {
  return comSessao({ papeis: ["coordenador"] }, async ({ supabase }) => {
    const id = numeroId((await params).id);
    const { turma_id } = await corpo(request);
    exigir(Number.isSafeInteger(turma_id) && turma_id > 0);
    // A primeira enturmação só pode ganhar uma vez, mesmo em duas sessões.
    return ok(await buscarUm(supabase.from("criancas").update({ turma_id })
      .eq("id", id).is("turma_id", null).select("id,turma_id,enturmada_em")));
  });
}
