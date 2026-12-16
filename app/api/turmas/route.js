import { comSessao } from "@/lib/api/sessao.js";
import { corpo, exigir, texto } from "@/lib/api/entrada.js";
import { consultar } from "@/lib/api/erros-banco.js";
import { ok } from "@/lib/api/respostas.js";

const campos = "id,nome,faixa_etaria";

export async function GET() {
  return comSessao({ papeis: ["coordenador", "cuidador"] }, async ({ supabase, perfil }) => {
    if (perfil.papel === "cuidador") {
      const vinculos = await consultar(supabase.from("cuidadores_turmas")
        .select(`turmas(${campos})`).eq("cuidador_id", perfil.id).order("turma_id"));
      return ok(vinculos.map(({ turmas }) => turmas));
    }
    return ok(await consultar(supabase.from("turmas").select(campos).order("nome")));
  });
}

export async function POST(request) {
  return comSessao({ papeis: ["coordenador"] }, async ({ supabase }) => {
    const { nome, faixa_etaria } = await corpo(request);
    exigir(["bercario_1", "bercario_2", "maternal_1"].includes(faixa_etaria));
    const turma = await consultar(supabase.from("turmas").insert({
      nome: texto(nome, true), faixa_etaria,
    }).select(campos).single(), { conflito: "NOME_EM_USO" });
    return ok(turma, 201);
  });
}
