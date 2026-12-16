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
    // Cursor pela chave primária para que novos avisos não desloquem as páginas.
    const avisos = [];
    let antes;
    for (;;) {
      let consulta = supabase.from("notificacoes").select("*,ocorrencias(ocorrida_em)")
        .eq("destinatario_id", perfil.id).order("id", { ascending: false }).limit(500);
      if (antes != null) consulta = consulta.lt("id", antes);
      const pagina = await consultar(consulta);
      if (!pagina.length) break;
      avisos.push(...pagina);
      antes = pagina.at(-1).id;
      if (pagina.length < 500) break;
    }
    avisos.sort((a, b) => Date.parse(b.criada_em) - Date.parse(a.criada_em));
    return ok(avisos.map(({ ocorrencias, ...aviso }) => aviso.tipo === "ocorrencia"
      ? { ...aviso, ocorrida_em: ocorrencias?.ocorrida_em ?? null }
      : aviso));
  });
}
