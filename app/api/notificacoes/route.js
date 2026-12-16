import { comSessao } from "@/lib/api/sessao.js";
import { consultar, contar } from "@/lib/api/erros-banco.js";
import { ok } from "@/lib/api/respostas.js";

export async function GET(request) {
  return comSessao({}, async ({ supabase, perfil }) => {
    if (new URL(request.url).searchParams.get("resumo") === "true") {
      const naoLidos = await contar(supabase.from("notificacoes").select("id", { head: true, count: "exact" })
        .eq("destinatario_id", perfil.id).is("lida_em", null));
      return ok({ naoLidos });
    }
    const avisos = await consultar(supabase.from("notificacoes").select("*,ocorrencias(ocorrida_em)")
      .eq("destinatario_id", perfil.id).order("criada_em", { ascending: false }));
    return ok(avisos.map(({ ocorrencias, ...aviso }) => aviso.tipo === "ocorrencia"
      ? { ...aviso, ocorrida_em: ocorrencias?.ocorrida_em ?? null }
      : aviso));
  });
}
