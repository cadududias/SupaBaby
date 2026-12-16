import { criarClienteServidor } from "@/lib/supabase/server.js";
import { falha, ok } from "@/lib/api/respostas.js";

export async function POST(request) {
  if (process.env.NODE_ENV !== "development") return falha("NAO_ENCONTRADO");
  const dados = await request.json().catch(() => null);
  if (typeof dados?.email !== "string" || typeof dados.senha !== "string") return falha("DADOS_INVALIDOS");
  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.signInWithPassword({ email: dados.email, password: dados.senha });
  if (error) return falha(error.status >= 500 ? "ERRO_INTERNO" : "SEM_SESSAO");
  return ok(null);
}
