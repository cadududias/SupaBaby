import { comCrianca } from "@/lib/api/crianca.js";
import { corpo, exigir, texto } from "@/lib/api/entrada.js";
import { consultar } from "@/lib/api/erros-banco.js";
import { ok } from "@/lib/api/respostas.js";

const campos = ["alergias", "restricoes_alimentares", "condicoes_saude", "tipo_sanguineo",
  "plano_saude", "pediatra_nome", "pediatra_telefone"];

export async function GET(request, { params }) {
  return comCrianca(params, {}, async ({ supabase, crianca }) => {
    return ok(await consultar(supabase.from("fichas_saude").select(campos.join(","))
      .eq("crianca_id", crianca.id).maybeSingle()));
  });
}

export async function PUT(request, { params }) {
  return comCrianca(params, { papeis: ["pais"] }, async ({ supabase, crianca }) => {
    const dados = await corpo(request);
    exigir(campos.every(campo => Object.hasOwn(dados, campo)));
    const ficha = Object.fromEntries(campos.map(campo => [campo, texto(dados[campo])]));
    exigir(!ficha.tipo_sanguineo || /^(A|B|AB|O)[+-]$/.test(ficha.tipo_sanguineo));
    return ok(await consultar(supabase.from("fichas_saude")
      .upsert({ crianca_id: crianca.id, ...ficha }).select(campos.join(",")).single()));
  });
}
