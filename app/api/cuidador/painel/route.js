import { comSessao } from "@/lib/api/sessao.js";
import { consultar } from "@/lib/api/erros-banco.js";
import { ok } from "@/lib/api/respostas.js";
import { intervaloDoDia, paraInstanteSP } from "@/lib/api/tempo.js";

// Mesma janela dos avisos de db/agendamentos.sql, inclusive na virada do dia.
const atrasoMs = 12 * 60 * 60 * 1000;
const antecedenciaMs = 15 * 60 * 1000;

async function listarPaginas(consulta) {
  const linhas = [];
  const tamanho = 500;
  for (let inicio = 0; ; inicio += tamanho) {
    const pagina = await consultar(consulta().order("id").range(inicio, inicio + tamanho - 1));
    linhas.push(...pagina);
    if (pagina.length < tamanho) return linhas;
  }
}

export async function GET() {
  return comSessao({ papeis: ["cuidador"] }, async ({ supabase }) => {
    const agora = Date.now();
    const hoje = paraInstanteSP(agora).slice(0, 10);
    const { inicio, fim } = intervaloDoDia(hoje);
    const inicioMs = Date.parse(inicio);
    const fimMs = Date.parse(fim);
    const de = new Date(Math.min(inicioMs, agora - atrasoMs)).toISOString();
    const ate = new Date(Math.max(fimMs, agora + antecedenciaMs)).toISOString();

    // As três leituras usam o RLS da mesma sessão. A quantidade de consultas
    // depende das páginas de resultados, não do número de crianças da turma.
    const [criancas, necessidades, ausencias] = await Promise.all([
      listarPaginas(() => supabase.from("criancas").select("id,nome,data_nascimento,turma_id").order("nome")),
      listarPaginas(() => supabase.from("necessidades_situacao")
        .select("id,crianca_id,categoria,descricao,prioridade,medicamento,dose,receita_path,previsto_para,status,situacao,atendida_em,nao_executada_em,justificativa")
        .gte("previsto_para", de).lte("previsto_para", ate)),
      listarPaginas(() => supabase.from("ausencias").select("crianca_id,inicio,fim")
        .lt("inicio", fim).gt("fim", inicio)),
    ]);

    const painel = new Map(criancas.map(crianca => [crianca.id, { crianca, necessidades: [], ausencias: [] }]));
    for (const n of necessidades) {
      const previsto = Date.parse(n.previsto_para);
      const doDia = previsto >= inicioMs && previsto < fimMs;
      if (doDia || (n.situacao === "pendente" && previsto >= agora - atrasoMs && previsto <= agora + antecedenciaMs)) {
        painel.get(n.crianca_id)?.necessidades.push(n);
      }
    }
    for (const { crianca_id, inicio, fim } of ausencias) {
      painel.get(crianca_id)?.ausencias.push({ inicio, fim });
    }
    return ok([...painel.values()]);
  });
}
