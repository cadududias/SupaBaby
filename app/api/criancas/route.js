import { comSessao } from "@/lib/api/sessao.js";
import { corpo, exigir, numeroId, texto } from "@/lib/api/entrada.js";
import { consultar } from "@/lib/api/erros-banco.js";
import { ok } from "@/lib/api/respostas.js";
import { validarData } from "@/lib/api/tempo.js";

const campos = "id,nome,data_nascimento,turma_id";

export async function GET(request) {
  return comSessao({}, async ({ supabase, perfil }) => {
    const filtros = new URL(request.url).searchParams;
    exigir(!(filtros.has("turma_id") && filtros.has("sem_turma")), "FILTROS_INCOMPATIVEIS");
    if (filtros.has("sem_turma")) {
      exigir(filtros.get("sem_turma") === "true");
      exigir(perfil.papel === "coordenador", "ACESSO_NEGADO");
      const lista = await consultar(supabase.from("criancas_sem_turma")
        .select("id,nome,data_nascimento").order("nome"));
      return ok(lista.map(crianca => ({ ...crianca, turma_id: null })));
    }
    let consulta = supabase.from("criancas").select(campos).order("nome");
    if (filtros.has("turma_id")) consulta = consulta.eq("turma_id", numeroId(filtros.get("turma_id")));
    return ok(await consultar(consulta));
  });
}

export async function POST(request) {
  return comSessao({ papeis: ["pais"] }, async ({ supabase }) => {
    const { nome, data_nascimento } = await corpo(request);
    exigir(validarData(data_nascimento));
    const crianca = await consultar(supabase.from("criancas").insert({
      nome: texto(nome, true), data_nascimento,
    }).select(campos).single());
    return ok(crianca, 201);
  });
}
