import { comSessao } from "@/lib/api/sessao.js";
import { consultar } from "@/lib/api/erros-banco.js";
import { ok } from "@/lib/api/respostas.js";

export async function GET() {
  return comSessao({}, async ({ supabase, perfil }) => {
    return ok(await consultar(supabase.from("notificacoes").select("*")
      .eq("destinatario_id", perfil.id).order("criada_em", { ascending: false })));
  });
}
