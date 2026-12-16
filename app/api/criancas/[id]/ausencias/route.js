import { periodoValido } from "@/lib/regras.js";
import { comCrianca } from "@/lib/api/crianca.js";
import { corpo, exigir, texto } from "@/lib/api/entrada.js";
import { consultar } from "@/lib/api/erros-banco.js";
import { caminhoValido, contarSuspensas } from "@/lib/api/necessidades.js";
import { ok } from "@/lib/api/respostas.js";
import { instanteValido } from "@/lib/api/tempo.js";

const campos = "id,inicio,fim,motivo,atestado_path";

export async function GET(request, { params }) {
  const filtros = new URL(request.url).searchParams;
  const previa = filtros.get("previa") === "true";
  return comCrianca(params, previa ? { papeis: ["pais"] } : {}, async ({ supabase, crianca }) => {
    if (previa) {
      const inicio = filtros.get("inicio");
      const fim = filtros.get("fim");
      exigir(instanteValido(inicio) && instanteValido(fim));
      exigir(periodoValido(inicio, fim), "PERIODO_INVALIDO");
      return ok({ suspensas: await contarSuspensas(supabase, crianca.id, inicio, fim) });
    }
    return ok(await consultar(supabase.from("ausencias").select(campos)
      .eq("crianca_id", crianca.id).order("inicio", { ascending: false })));
  });
}

export async function POST(request, { params }) {
  return comCrianca(params, { papeis: ["pais"] }, async ({ supabase, crianca }) => {
    const { inicio, fim, motivo, atestado_path = null } = await corpo(request);
    exigir(instanteValido(inicio) && instanteValido(fim));
    exigir(periodoValido(inicio, fim), "PERIODO_INVALIDO");
    exigir(atestado_path === null || caminhoValido(atestado_path, crianca.id, "atestado"));
    const motivoValidado = texto(motivo, true);
    // Recontar antes do INSERT. Uma falha de contagem não deve impedir o aviso.
    const suspensas = await contarSuspensas(supabase, crianca.id, inicio, fim).catch(() => null);
    const ausencia = await consultar(supabase.from("ausencias").insert({
      crianca_id: crianca.id, inicio, fim, motivo: motivoValidado, atestado_path,
    }).select(`crianca_id,${campos}`).single(), { regra: "PERIODO_INVALIDO" });
    return ok({ ...ausencia, suspensas }, 201);
  });
}
