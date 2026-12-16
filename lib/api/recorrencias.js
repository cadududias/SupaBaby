import { ocorreNoDia } from "../regras.js";
import { dadosComuns } from "./necessidades.js";
import { consultar } from "./erros-banco.js";
import { exigir } from "./entrada.js";
import { instanteLocal, paraInstanteSP, somarDias, validarData } from "./tempo.js";

export function dadosSerie(crianca, dados) {
  const comuns = dadosComuns(crianca, dados);
  const { horarios, dias_semana, data_inicio, data_fim = null } = dados;
  exigir(Array.isArray(horarios) && horarios.length &&
    horarios.every(h => typeof h === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(h)), "REGRA_INVALIDA");
  exigir(Array.isArray(dias_semana) && dias_semana.length &&
    dias_semana.every(d => Number.isInteger(d) && d >= 1 && d <= 7), "REGRA_INVALIDA");
  exigir(validarData(data_inicio) && (data_fim === null ||
    (validarData(data_fim) && data_fim >= data_inicio)), "REGRA_INVALIDA");
  return { ...comuns, horarios: [...new Set(horarios)].sort(), dias_semana: [...new Set(dias_semana)],
    data_inicio, data_fim };
}

// O Postgres devolve time[] com segundos. A interface edita HH:mm.
export function normalizarSerie(serie) {
  return { ...serie, horarios: serie.horarios.map(h => h.slice(0, 5)) };
}

const ativaMedicacao = serie => serie.status === "ativa" && serie.categoria === "medicacao";
const nome = valor => valor.trim().toLowerCase();

export function horariosIgnorados(serie, necessidades, agora) {
  if (!ativaMedicacao(serie)) return [];
  const ocupados = new Set(necessidades
    .filter(n => n.recorrencia_id !== serie.id && nome(n.medicamento) === nome(serie.medicamento))
    .map(n => Date.parse(n.previsto_para)));
  if (!ocupados.size) return [];
  const hoje = paraInstanteSP(agora).slice(0, 10);
  const conflitos = new Set();
  for (let i = 0; i <= 7; i++) {
    const dia = somarDias(hoje, i);
    if (!ocorreNoDia(serie, dia)) continue;
    for (const hora of serie.horarios) {
      const instante = instanteLocal(dia, hora.slice(0, 5));
      if (Date.parse(instante) > agora.getTime() && ocupados.has(Date.parse(instante))) conflitos.add(instante);
    }
  }
  return [...conflitos].sort();
}

export async function comConflitos(supabase, criancaId, series) {
  const agora = new Date();
  const necessidades = [];
  if (series.some(ativaMedicacao)) {
    const hoje = paraInstanteSP(agora).slice(0, 10);
    const fim = instanteLocal(somarDias(hoje, 8), "00:00");
    // Uma busca por criança, mesmo com várias séries. A geração cabe ao gatilho.
    const tamanho = 500;
    for (let inicio = 0; ; inicio += tamanho) {
      const pagina = await consultar(supabase.from("necessidades")
        .select("recorrencia_id,medicamento,previsto_para").eq("crianca_id", criancaId)
        .eq("categoria", "medicacao").gt("previsto_para", agora.toISOString()).lt("previsto_para", fim)
        .order("id").range(inicio, inicio + tamanho - 1));
      necessidades.push(...pagina);
      if (pagina.length < tamanho) break;
    }
  }
  return series.map(serie => ({
    ...normalizarSerie(serie), horarios_ignorados: horariosIgnorados(serie, necessidades, agora),
  }));
}
