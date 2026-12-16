import { comCrianca } from "@/lib/api/crianca.js";
import { exigir } from "@/lib/api/entrada.js";
import { consultar } from "@/lib/api/erros-banco.js";
import { ok } from "@/lib/api/respostas.js";
import { paraInstanteSP, validarData } from "@/lib/api/tempo.js";

export async function GET(request, { params }) {
  return comCrianca(params, {}, async ({ supabase, crianca }) => {
    const dia = new URL(request.url).searchParams.get("data");
    exigir(validarData(dia));
    const agenda = await consultar(supabase.from("linha_do_tempo")
      .select("crianca_id,dia,momento,tipo,registro_id,resumo")
      .eq("crianca_id", crianca.id).eq("dia", dia).order("momento"));
    return ok(agenda.map(evento => ({ ...evento, momento: paraInstanteSP(evento.momento) })));
  });
}
