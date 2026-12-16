import { comCrianca } from "@/lib/api/crianca.js";
import { corpo } from "@/lib/api/entrada.js";
import { consultar } from "@/lib/api/erros-banco.js";
import { conferirReceita } from "@/lib/api/necessidades.js";
import { comConflitos, dadosSerie } from "@/lib/api/recorrencias.js";
import { ok } from "@/lib/api/respostas.js";

export async function GET(request, { params }) {
  return comCrianca(params, {}, async ({ supabase, crianca }) => {
    const series = await consultar(supabase.from("recorrencias").select("*")
      .eq("crianca_id", crianca.id).order("id"));
    return ok(await comConflitos(supabase, crianca.id, series));
  });
}

export async function POST(request, { params }) {
  return comCrianca(params, { papeis: ["pais"] }, async ({ supabase, crianca }) => {
    const dados = dadosSerie(crianca, await corpo(request));
    await conferirReceita(supabase, dados);
    const serie = await consultar(supabase.from("recorrencias")
      .insert({ ...dados, crianca_id: crianca.id }).select("*").single(), { regra: "SEM_TURMA" });
    const [resultado] = await comConflitos(supabase, crianca.id, [serie]);
    return ok(resultado, 201);
  });
}
