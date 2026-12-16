import { validarDesfecho } from "@/lib/regras.js";
import { comSessao } from "@/lib/api/sessao.js";
import { corpo, exigir, numeroId, texto } from "@/lib/api/entrada.js";
import { buscarUm, consultar } from "@/lib/api/erros-banco.js";
import { ok } from "@/lib/api/respostas.js";
import { paraInstanteSP } from "@/lib/api/tempo.js";

const opcoes = {
  papeis: ["cuidador"],
  mensagemNegado: "Apenas cuidadores aprovados podem registrar o resultado.",
};

export async function POST(request, { params }) {
  return comSessao(opcoes, async ({ supabase }) => {
    const id = numeroId((await params).id);
    const ausente = "NECESSIDADE_NAO_ENCONTRADA";
    const { status } = await buscarUm(supabase.from("necessidades").select("status").eq("id", id), ausente);
    const dados = await corpo(request);
    const justificativa = texto(dados.justificativa);
    // Uma necessidade suspensa ainda pode ser atendida. Vale o status persistido.
    const codigo = validarDesfecho(status, dados.resultado, justificativa);
    exigir(!codigo, codigo);

    const insercao = dados.resultado === "atendida"
      ? supabase.from("atendimentos").insert({ necessidade_id: id })
      : supabase.from("nao_execucoes").insert({ necessidade_id: id, justificativa });
    await consultar(insercao, { conflito: "JA_REGISTRADA", regra: "JUSTIFICATIVA_OBRIGATORIA" });

    const resultado = await buscarUm(supabase.from("necessidades_situacao")
      .select("situacao,atendida_por,atendida_em,nao_executada_por,nao_executada_em,justificativa")
      .eq("id", id), ausente);
    for (const campo of ["atendida_em", "nao_executada_em"]) {
      if (resultado[campo]) resultado[campo] = paraInstanteSP(resultado[campo]);
    }
    return ok({ necessidade_id: id, ...resultado }, 201);
  });
}
