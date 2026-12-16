import { comSessao } from "@/lib/api/sessao.js";
import { contar, traduzirErroBanco } from "@/lib/api/erros-banco.js";
import { exigir, numeroId } from "@/lib/api/entrada.js";
import { instanteValido } from "@/lib/api/tempo.js";
import { ok } from "@/lib/api/respostas.js";

function formatar({ ocorrencias, ...aviso }) {
  return aviso.tipo === "ocorrencia"
    ? { ...aviso, ocorrida_em: ocorrencias?.ocorrida_em ?? null }
    : aviso;
}

export async function GET(request) {
  return comSessao({}, async ({ supabase, perfil }) => {
    const filtros = new URL(request.url).searchParams;
    if (filtros.get("resumo") === "true") {
      const naoLidos = await contar(supabase.from("notificacoes").select("id", { head: true, count: "exact" })
        .eq("destinatario_id", perfil.id).is("lida_em", null));
      return ok({ naoLidos });
    }

    // A tela solicita uma página. Sem parâmetros, preservar o contrato de lista completa.
    const paginar = filtros.get("pagina") === "true";
    const tamanho = paginar ? 50 : 500;
    let antes = filtros.get("antes");
    let id = filtros.get("id");
    if (antes !== null || id !== null) {
      exigir(paginar && instanteValido(antes));
      id = numeroId(id);
    }

    const avisos = [];
    for (;;) {
      let consulta = supabase.from("notificacoes").select("*,ocorrencias(ocorrida_em)", { count: "exact" })
        .eq("destinatario_id", perfil.id)
        .order("criada_em", { ascending: false }).order("id", { ascending: false })
        .limit(tamanho);
      // Preservar os microssegundos do banco. O id desempata avisos do mesmo instante.
      if (antes) consulta = consulta.or(`criada_em.lt.${antes},and(criada_em.eq.${antes},id.lt.${id})`);
      const { data: lote, count, error } = await consulta;
      if (error) throw traduzirErroBanco(error);
      // O limite configurado no projeto pode ser menor que o solicitado pela API.
      const temMais = lote.length > 0 && (count == null ? lote.length === tamanho : count > lote.length);
      avisos.push(...lote.map(formatar));
      const ultimo = avisos.at(-1);
      if (paginar) {
        const proxima = temMais ? { antes: ultimo.criada_em, id: ultimo.id } : null;
        return ok({ avisos, proxima });
      }
      if (!temMais) return ok(avisos);
      antes = ultimo.criada_em;
      id = ultimo.id;
    }
  });
}
