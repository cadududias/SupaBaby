import { comSessao } from "@/lib/api/sessao.js";
import { contar, listarPaginas } from "@/lib/api/erros-banco.js";
import { ok } from "@/lib/api/respostas.js";
import { intervaloDoDia, paraInstanteSP } from "@/lib/api/tempo.js";

const total = { count: "exact", head: true };

async function contadores(supabase) {
  const [pedidos, semTurma] = await Promise.all([
    contar(supabase.from("pedidos_cadastro").select("id", total).eq("status", "pendente")),
    contar(supabase.from("criancas_sem_turma").select("id", total)),
  ]);
  return { pedidos, semTurma };
}

async function indicadoresDoDia(supabase) {
  const agora = new Date().toISOString();
  const { inicio, fim } = intervaloDoDia(paraInstanteSP(agora).slice(0, 10));
  const [ocorrencias, pendentes, ausencias] = await Promise.all([
    contar(supabase.from("ocorrencias").select("id", total).gte("ocorrida_em", inicio).lt("ocorrida_em", fim)),
    // A visão já exclui da situação pendente os horários cobertos por ausência.
    listarPaginas(() => supabase.from("necessidades_situacao").select("crianca_id")
      .eq("situacao", "pendente").gte("previsto_para", inicio).lt("previsto_para", agora)),
    listarPaginas(() => supabase.from("ausencias").select("crianca_id").lte("inicio", agora).gt("fim", agora)),
  ]);
  const ausentesAgora = new Set(ausencias.map(a => a.crianca_id));
  const atrasadas = pendentes.filter(n => !ausentesAgora.has(n.crianca_id)).length;
  return { atrasadas, ocorrencias };
}

export async function GET(request) {
  return comSessao({ papeis: ["coordenador"] }, async ({ supabase }) => {
    const apenasBarra = new URL(request.url).searchParams.get("contadores") === "true";
    const [barra, dia] = await Promise.all([
      contadores(supabase), apenasBarra ? null : indicadoresDoDia(supabase),
    ]);
    return ok({ ...barra, ...dia });
  });
}
