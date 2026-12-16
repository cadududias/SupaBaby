export const ERROS = {
  DADOS_INVALIDOS: [400, "Confira os dados enviados."],
  FILTROS_INCOMPATIVEIS: [400, "Use turma_id ou sem_turma, não os dois."],
  ARQUIVO_INVALIDO: [400, "Envie um PDF, JPG ou PNG de até 5 MB."],
  SEM_SESSAO: [401, "Entre para continuar."],
  ACESSO_NEGADO: [403, "Você não tem permissão para esta ação."],
  CADASTRO_PENDENTE: [403, "Seu cadastro está aguardando aprovação do coordenador."],
  CADASTRO_RECUSADO: [403, "Seu cadastro foi recusado. Você pode pedir de novo."],
  NAO_ENCONTRADO: [404, "Registro não encontrado."],
  CADASTRO_JA_PEDIDO: [409, "Seu cadastro já está aguardando aprovação ou já foi aprovado."],
  NOME_EM_USO: [409, "Já existe uma turma com esse nome."],
  EMAIL_EM_USO: [409, "Este e-mail já está em uso."],
  SONO_EM_ABERTO: [409, "Já existe um sono em aberto para esta criança."],
  MEDICACAO_DUPLICADA: [409, "Já existe esse medicamento neste horário para a criança."],
  RECORRENCIA_CANCELADA: [409, "Recorrência cancelada não pode ser alterada."],
  SEM_TURMA: [422, "A criança ainda não tem turma. Aguarde o coordenador."],
  DESCRICAO_OBRIGATORIA: [422, "Descreva a necessidade."],
  MEDICACAO_INCOMPLETA: [422, "Informe o medicamento, a dose e a receita."],
  PERIODO_INVALIDO: [422, "O fim precisa ser depois do início."],
  HUMOR_OU_ATIVIDADE: [422, "Informe o humor ou uma atividade."],
  REGRA_INVALIDA: [422, "Confira horários, dias da semana e datas da recorrência."],
  RESULTADO_INVALIDO: [400, "Escolha atendida ou não executada."],
  NECESSIDADE_NAO_ENCONTRADA: [404, "Necessidade não encontrada."],
  JA_REGISTRADA: [409, "Esta necessidade já tem um resultado. Atualize a agenda."],
  JUSTIFICATIVA_OBRIGATORIA: [422, "Informe por que a necessidade não foi executada."],
  ERRO_INTERNO: [500, "Tente de novo em instantes."],
};

export function ok(dados, status = 200) {
  return Response.json(dados, { status });
}

export function erro(status, codigo, mensagem) {
  return Response.json({ codigo, mensagem }, { status });
}

export function falha(codigo, mensagem) {
  const [status, padrao] = ERROS[codigo];
  return erro(status, codigo, mensagem ?? padrao);
}
