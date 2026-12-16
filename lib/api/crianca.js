import { comSessao } from "./sessao.js";
import { buscarUm } from "./erros-banco.js";
import { numeroId } from "./entrada.js";

// Consultar a criança com RLS antes dos registros distingue lista vazia de falta de vínculo.
export function comCrianca(params, opcoes, executar) {
  return comSessao(opcoes, async sessao => {
    const id = numeroId((await params).id);
    const crianca = await buscarUm(sessao.supabase.from("criancas").select("id,turma_id").eq("id", id));
    return executar({ ...sessao, crianca });
  });
}
