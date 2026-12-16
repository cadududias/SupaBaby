export function podePedirCadastro(status) {
  return status == null || status === "recusado";
}

export function periodoValido(inicio, fim) {
  return new Date(fim) > new Date(inicio);
}

export function temHumorOuAtividade(humor, atividades) {
  return Boolean(humor?.trim() || atividades?.trim());
}

export function validarNecessidade(turmaId, dados) {
  if (turmaId == null) return "SEM_TURMA";
  if (!dados.descricao?.trim()) return "DESCRICAO_OBRIGATORIA";
  if (dados.categoria === "medicacao" &&
      ![dados.medicamento, dados.dose, dados.receita_path].every(valor => valor?.trim())) {
    return "MEDICACAO_INCOMPLETA";
  }
  return null;
}

export function validarDesfecho(status, resultado, justificativa) {
  if (!["atendida", "nao_executada"].includes(resultado)) return "RESULTADO_INVALIDO";
  if (status !== "pendente") return "JA_REGISTRADA";
  if (resultado === "nao_executada" && !justificativa?.trim()) return "JUSTIFICATIVA_OBRIGATORIA";
  return null;
}

export function ocorreNoDia(serie, dia) {
  const diaSemana = new Date(dia + "T00:00:00Z").getUTCDay() || 7;
  return serie.status === "ativa" && dia >= serie.data_inicio &&
    (!serie.data_fim || dia <= serie.data_fim) && serie.dias_semana.includes(diaSemana);
}

export function emAusencia(instante, ausencias) {
  const momento = new Date(instante);
  return ausencias.some(({ inicio, fim }) => new Date(inicio) <= momento && momento < new Date(fim));
}

export function tipoAlerta(n, agora, ausencias, minutos) {
  if (n.status !== "pendente" || emAusencia(agora, ausencias) || emAusencia(n.previsto_para, ausencias)) {
    return null;
  }
  const falta = new Date(n.previsto_para) - new Date(agora);
  if (falta < 0) return "necessidade_atrasada";
  return falta <= minutos * 60000 ? "necessidade_proxima" : null;
}
