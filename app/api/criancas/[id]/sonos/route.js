import { comCrianca } from "@/lib/api/crianca.js";
import { exigir } from "@/lib/api/entrada.js";
import { consultar } from "@/lib/api/erros-banco.js";
import { ok } from "@/lib/api/respostas.js";
import { dadosSono, registrarRotina } from "@/lib/api/rotina.js";

export async function POST(request, { params }) {
  return registrarRotina(params, request, "sonos", dadosSono, { conflito: "SONO_EM_ABERTO" });
}

export async function GET(request, { params }) {
  return comCrianca(params, { papeis: ["cuidador"] }, async ({ supabase, crianca }) => {
    exigir(new URL(request.url).searchParams.get("abertos") === "true");
    return ok(await consultar(supabase.from("sonos")
      .select("id,crianca_id,inicio,fim,qualidade,registrado_por,registrado_em")
      .eq("crianca_id", crianca.id).is("fim", null).order("inicio")));
  });
}
