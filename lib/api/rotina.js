import { periodoValido } from "../regras.js";
import { comCrianca } from "./crianca.js";
import { corpo, exigir } from "./entrada.js";
import { consultar } from "./erros-banco.js";
import { ok } from "./respostas.js";
import { instanteValido } from "./tempo.js";

export function registrarRotina(params, request, tabela, preparar, opcoes) {
  return comCrianca(params, { papeis: ["cuidador"] }, async ({ supabase, crianca }) => {
    const dados = preparar(await corpo(request));
    const registro = await consultar(supabase.from(tabela)
      .insert({ crianca_id: crianca.id, ...dados }).select("*").single(), opcoes);
    return ok(registro, 201);
  });
}

export function dadosSono({ inicio, fim = null, qualidade = null }) {
  exigir(instanteValido(inicio) && (fim === null || instanteValido(fim)));
  exigir(qualidade === null || ["boa", "regular", "ruim"].includes(qualidade));
  if (fim) exigir(periodoValido(inicio, fim), "PERIODO_INVALIDO");
  return { inicio, fim, qualidade };
}
