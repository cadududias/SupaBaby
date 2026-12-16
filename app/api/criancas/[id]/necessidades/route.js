import { comCrianca } from "@/lib/api/crianca.js";
import { corpo, exigir } from "@/lib/api/entrada.js";
import { consultar } from "@/lib/api/erros-banco.js";
import { conferirReceita, dadosComuns } from "@/lib/api/necessidades.js";
import { ok } from "@/lib/api/respostas.js";
import { instanteValido, intervaloDoDia, validarData } from "@/lib/api/tempo.js";

export async function GET(request, { params }) {
  return comCrianca(params, {}, async ({ supabase, crianca }) => {
    const data = new URL(request.url).searchParams.get("data");
    exigir(validarData(data));
    const { inicio, fim } = intervaloDoDia(data);
    return ok(await consultar(supabase.from("necessidades_situacao").select("*")
      .eq("crianca_id", crianca.id).gte("previsto_para", inicio).lt("previsto_para", fim)
      .order("previsto_para")));
  });
}

export async function POST(request, { params }) {
  return comCrianca(params, { papeis: ["pais"] }, async ({ supabase, crianca }) => {
    const dados = await corpo(request);
    const comuns = dadosComuns(crianca, dados);
    exigir(instanteValido(dados.previsto_para));
    await conferirReceita(supabase, comuns);
    const necessidade = await consultar(supabase.from("necessidades").insert({
      ...comuns, crianca_id: crianca.id, previsto_para: dados.previsto_para,
    }).select("id").single(), { conflito: "MEDICACAO_DUPLICADA", regra: "SEM_TURMA" });
    // A previsão já pode cair em uma ausência, mesmo com status pendente.
    return ok(await consultar(supabase.from("necessidades_situacao").select("*")
      .eq("id", necessidade.id).single()), 201);
  });
}
