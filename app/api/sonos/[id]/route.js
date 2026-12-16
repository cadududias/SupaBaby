import { comSessao } from "@/lib/api/sessao.js";
import { buscarUm } from "@/lib/api/erros-banco.js";
import { corpo, exigir, numeroId } from "@/lib/api/entrada.js";
import { dadosSono } from "@/lib/api/rotina.js";
import { ok } from "@/lib/api/respostas.js";

export async function PATCH(request, { params }) {
  return comSessao({ papeis: ["cuidador"] }, async ({ supabase, perfil }) => {
    const id = numeroId((await params).id);
    const sono = await buscarUm(supabase.from("sonos").select("inicio,registrado_por").eq("id", id));
    exigir(sono.registrado_por === perfil.id, "ACESSO_NEGADO");
    const { fim, qualidade } = await corpo(request);
    exigir(fim != null);
    dadosSono({ inicio: sono.inicio, fim, qualidade });
    return ok(await buscarUm(supabase.from("sonos").update({ fim, qualidade: qualidade ?? null })
      .eq("id", id).eq("registrado_por", perfil.id).is("fim", null).select("*")));
  });
}
