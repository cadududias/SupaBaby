import { comSessao } from "@/lib/api/sessao.js";
import { consultar } from "@/lib/api/erros-banco.js";
import { ok } from "@/lib/api/respostas.js";

export async function GET() {
  return comSessao({}, async ({ supabase, perfil }) => {
    const avisos = await consultar(supabase.from("notificacoes").select("*,ocorrencias(ocorrida_em)")
      .eq("destinatario_id", perfil.id).order("criada_em", { ascending: false }));
    return ok(avisos.map(({ ocorrencias, ...aviso }) => aviso.tipo === "ocorrencia"
      ? { ...aviso, ocorrida_em: ocorrencias?.ocorrida_em ?? null }
      : aviso));
  });
}
