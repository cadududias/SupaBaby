import { comSessao } from "@/lib/api/sessao.js";
import { corpo, exigir, numeroId } from "@/lib/api/entrada.js";
import { buscarUm, consultar } from "@/lib/api/erros-banco.js";
import { conferirReceita } from "@/lib/api/necessidades.js";
import { comConflitos, dadosSerie, normalizarSerie } from "@/lib/api/recorrencias.js";
import { ok } from "@/lib/api/respostas.js";

export async function PATCH(request, { params }) {
  return comSessao({ papeis: ["pais"] }, async ({ supabase }) => {
    const id = numeroId((await params).id);
    const atual = await buscarUm(supabase.from("recorrencias").select("*").eq("id", id));
    exigir(atual.status !== "cancelada", "RECORRENCIA_CANCELADA");
    const crianca = await buscarUm(supabase.from("criancas").select("id,turma_id").eq("id", atual.crianca_id));
    const alteracoes = await corpo(request);
    const dados = dadosSerie(crianca, { ...normalizarSerie(atual), ...alteracoes });
    const patch = Object.fromEntries(Object.entries(dados).filter(([chave]) => Object.hasOwn(alteracoes, chave)));
    if (alteracoes.categoria && alteracoes.categoria !== "medicacao") {
      Object.assign(patch, { medicamento: null, dose: null, receita_path: null });
    }
    if (Object.hasOwn(alteracoes, "status")) {
      exigir(["ativa", "pausada", "cancelada"].includes(alteracoes.status), "REGRA_INVALIDA");
      patch.status = alteracoes.status;
    }
    exigir(Object.keys(patch).length);
    // Uma receita indisponível nunca deve impedir a pausa ou o cancelamento da série.
    const interrompendo = Object.keys(patch).length === 1 && ["pausada", "cancelada"].includes(patch.status);
    if (!interrompendo) await conferirReceita(supabase, dados);
    const serie = await consultar(supabase.from("recorrencias").update(patch)
      .eq("id", id).neq("status", "cancelada").select("*").maybeSingle(), { regra: "REGRA_INVALIDA" });
    exigir(serie, "RECORRENCIA_CANCELADA");
    const [resultado] = await comConflitos(supabase, crianca.id, [serie]);
    return ok(resultado);
  });
}
