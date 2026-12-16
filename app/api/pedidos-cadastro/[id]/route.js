import { comSessao } from "@/lib/api/sessao.js";
import { corpo, exigir, numeroId } from "@/lib/api/entrada.js";
import { consultar } from "@/lib/api/erros-banco.js";
import { ok } from "@/lib/api/respostas.js";

export async function PATCH(request, { params }) {
  return comSessao({ papeis: ["coordenador"] }, async ({ supabase }) => {
    const id = numeroId((await params).id);
    const { aprovar } = await corpo(request);
    exigir(typeof aprovar === "boolean");
    await consultar(supabase.rpc("decidir_pedido_cadastro", { p_pedido: id, p_aprovar: aprovar }));
    return ok({ id, status: aprovar ? "aprovado" : "recusado" });
  });
}
