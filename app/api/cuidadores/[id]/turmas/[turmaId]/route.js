import { comSessao } from "@/lib/api/sessao.js";
import { exigir, numeroId } from "@/lib/api/entrada.js";
import { traduzirErroBanco } from "@/lib/api/erros-banco.js";
import { falha, ok } from "@/lib/api/respostas.js";

export async function PUT(request, { params }) {
  return comSessao({ papeis: ["coordenador"] }, async ({ supabase }) => {
    const { id, turmaId } = await params;
    exigir(/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(id));
    const vinculo = { cuidador_id: id, turma_id: numeroId(turmaId) };
    const { error } = await supabase.from("cuidadores_turmas").insert(vinculo);
    // O gatilho confere o papel antes da FK. Usuário ausente também gera 23514.
    if (error?.code === "23514") return falha("NAO_ENCONTRADO");
    if (error && error.code !== "23505") return traduzirErroBanco(error);
    return ok(vinculo);
  });
}
