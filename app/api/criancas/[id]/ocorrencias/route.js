import { comCrianca } from "@/lib/api/crianca.js";
import { corpo, exigir, texto } from "@/lib/api/entrada.js";
import { consultar } from "@/lib/api/erros-banco.js";
import { ok } from "@/lib/api/respostas.js";
import { instanteValido } from "@/lib/api/tempo.js";

export async function POST(request, { params }) {
  return comCrianca(params, { papeis: ["cuidador"] }, async ({ supabase, crianca }) => {
    const { tipo, descricao, ocorrida_em } = await corpo(request);
    exigir(ocorrida_em === undefined || instanteValido(ocorrida_em));
    const registro = await consultar(supabase.from("ocorrencias").insert({
      crianca_id: crianca.id, tipo: texto(tipo, true), descricao: texto(descricao), ocorrida_em,
    }).select("id,crianca_id,tipo,descricao,ocorrida_em").single());
    return ok(registro, 201);
  });
}
