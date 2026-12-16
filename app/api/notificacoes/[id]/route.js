import { comSessao } from "@/lib/api/sessao.js";
import { corpo, exigir, numeroId } from "@/lib/api/entrada.js";
import { buscarUm } from "@/lib/api/erros-banco.js";
import { ok } from "@/lib/api/respostas.js";

export async function PATCH(request, { params }) {
  return comSessao({}, async ({ supabase, perfil }) => {
    const id = numeroId((await params).id);
    exigir((await corpo(request)).lida === true);
    return ok(await buscarUm(supabase.from("notificacoes").update({ lida_em: new Date().toISOString() })
      .eq("id", id).eq("destinatario_id", perfil.id).select("id,lida_em")));
  });
}
