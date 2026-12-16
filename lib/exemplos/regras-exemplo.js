// Regras do contrato (docs/05-rotas.md, "Funções de regra de negócio") em versão de exemplo, só para a Fase 1.
// A versão oficial é lib/regras.js (Doc 2, Gabriel). No T21 as telas passam a usar a API real e este arquivo sai.
// Funções puras: recebem o relógio (`agora`) em vez de ler a hora do computador.

export const FUSO = "America/Sao_Paulo";
/**
 * Antecedência do alerta de horário (RF20), em minutos. PROVISÓRIA: 15 é o valor do protótipo e a decisão do time
 * (antecedência e repetição do alerta) ainda está em aberto (06-tasks, seção 6; 04-layout, seção 6).
 * É o único lugar onde o valor está escrito: as telas do cuidador usam esta constante via tipoAlerta().
 */
export const ANTECEDENCIA_ALERTA_MIN = 15;

const fmtDia = new Intl.DateTimeFormat("sv-SE", { timeZone: FUSO });
const fmtHora = new Intl.DateTimeFormat("sv-SE", { timeZone: FUSO, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

export const ms = (instante) => (instante instanceof Date ? instante.getTime() : Date.parse(instante));
/** AAAA-MM-DD do instante, em São Paulo. */
export const diaSP = (instante) => fmtDia.format(ms(instante));
/** HH:mm do instante, em São Paulo. */
export const horaSP = (instante) => fmtHora.format(ms(instante));
/** Instante ISO com -03:00 (São Paulo não tem horário de verão desde 2019). */
export const isoSP = (instante) => new Date(ms(instante) - 3 * 3600 * 1000).toISOString().slice(0, 19) + "-03:00";
export const instanteDe = (dia, hhmm) => `${dia}T${hhmm.slice(0, 5)}:00-03:00`;
export function somaDias(dia, n) {
  const d = new Date(dia + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
/** 1 (segunda) a 7 (domingo). */
export function diaSemana(dia) {
  const n = new Date(dia + "T12:00:00Z").getUTCDay();
  return n === 0 ? 7 : n;
}
/** "2026-12-15T10:00" (hora local de São Paulo, como vem de um datetime-local) para ISO com -03:00. */
export const isoLocalSP = (local) => (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local ?? "") ? `${local}:00-03:00` : local);
export const normaliza = (texto) => String(texto ?? "").trim().toLowerCase();
const vazio = (texto) => String(texto ?? "").trim() === "";

export function podePedirCadastro(status) {
  return status == null || status === "recusado";
}

export function periodoValido(inicio, fim) {
  return ms(fim) > ms(inicio);
}

export function temHumorOuAtividade(humor, atividades) {
  return Boolean(humor) || !vazio(atividades);
}

/** Devolve o código do primeiro erro ou null. */
export function validarNecessidade(turmaId, dados) {
  if (turmaId == null) return "SEM_TURMA";
  if (vazio(dados.descricao)) return "DESCRICAO_OBRIGATORIA";
  if (dados.categoria === "medicacao" && (vazio(dados.medicamento) || vazio(dados.dose) || vazio(dados.receita_path))) {
    return "MEDICACAO_INCOMPLETA";
  }
  return null;
}

export function validarDesfecho(status, resultado, justificativa) {
  if (resultado !== "atendida" && resultado !== "nao_executada") return "RESULTADO_INVALIDO";
  if (status !== "pendente") return "JA_REGISTRADA";
  if (resultado === "nao_executada" && vazio(justificativa)) return "JUSTIFICATIVA_OBRIGATORIA";
  return null;
}

export function ocorreNoDia(serie, dia) {
  if (serie.status !== "ativa") return false;
  if (dia < serie.data_inicio) return false;
  if (serie.data_fim && dia > serie.data_fim) return false;
  return serie.dias_semana.includes(diaSemana(dia));
}

/** Regra da série: horários, dias e datas coerentes. */
export function regraValida(serie) {
  const horariosOk = Array.isArray(serie.horarios) && serie.horarios.length > 0 && serie.horarios.every((h) => /^([01]\d|2[0-3]):[0-5]\d$/.test(h));
  const diasOk = Array.isArray(serie.dias_semana) && serie.dias_semana.length > 0 && serie.dias_semana.every((d) => Number.isInteger(d) && d >= 1 && d <= 7);
  const datasOk = /^\d{4}-\d{2}-\d{2}$/.test(serie.data_inicio || "") && (!serie.data_fim || serie.data_fim >= serie.data_inicio);
  return horariosOk && diasOk && datasOk;
}

/** inicio <= instante < fim para algum período. */
export function emAusencia(instante, ausencias) {
  const t = ms(instante);
  return ausencias.some((a) => ms(a.inicio) <= t && t < ms(a.fim));
}

/** necessidade_atrasada, necessidade_proxima ou null (RF20, RF22). */
export function tipoAlerta(n, agora, ausencias, minutos = ANTECEDENCIA_ALERTA_MIN) {
  if (n.status !== "pendente") return null;
  const previsto = ms(n.previsto_para);
  const t = ms(agora);
  if (emAusencia(agora, ausencias) || emAusencia(n.previsto_para, ausencias)) return null;
  if (t > previsto) return "necessidade_atrasada";
  if (t >= previsto - minutos * 60 * 1000) return "necessidade_proxima";
  return null;
}
