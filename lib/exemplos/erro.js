// Erro da API de exemplo. No T21 a camada real lança o mesmo ErroApi a partir do JSON { codigo, mensagem }.

/** Códigos e mensagens de docs/06-tasks.md (4.4) e do detalhe do desfecho em docs/05-rotas.md. */
export const ERROS = {
  DADOS_INVALIDOS: [400, "Confira os dados enviados."],
  FILTROS_INCOMPATIVEIS: [400, "Use turma_id ou sem_turma, não os dois."],
  ARQUIVO_INVALIDO: [400, "Envie um PDF, JPG ou PNG de até 5 MB."],
  RESULTADO_INVALIDO: [400, "Escolha atendida ou não executada."],
  SEM_SESSAO: [401, "Entre para continuar."],
  ACESSO_NEGADO: [403, "Você não tem permissão para esta ação."],
  CADASTRO_PENDENTE: [403, "Seu cadastro está aguardando aprovação do coordenador."],
  CADASTRO_RECUSADO: [403, "Seu cadastro foi recusado. Você pode pedir de novo."],
  NAO_ENCONTRADO: [404, "Registro não encontrado."],
  NECESSIDADE_NAO_ENCONTRADA: [404, "Necessidade não encontrada."],
  CADASTRO_JA_PEDIDO: [409, "Seu cadastro já está aguardando aprovação ou já foi aprovado."],
  NOME_EM_USO: [409, "Já existe uma turma com esse nome."],
  EMAIL_EM_USO: [409, "Este e-mail já está em uso."],
  MEDICACAO_DUPLICADA: [409, "Já existe esse medicamento neste horário para a criança."],
  RECORRENCIA_CANCELADA: [409, "Recorrência cancelada não pode ser alterada."],
  JA_REGISTRADA: [409, "Esta necessidade já tem um resultado. Atualize a agenda."],
  SEM_TURMA: [422, "A criança ainda não tem turma. Aguarde o coordenador."],
  DESCRICAO_OBRIGATORIA: [422, "Descreva a necessidade."],
  MEDICACAO_INCOMPLETA: [422, "Informe o medicamento, a dose e a receita."],
  PERIODO_INVALIDO: [422, "O fim precisa ser depois do início."],
  HUMOR_OU_ATIVIDADE: [422, "Informe o humor ou uma atividade."],
  REGRA_INVALIDA: [422, "Confira horários, dias da semana e datas da recorrência."],
  JUSTIFICATIVA_OBRIGATORIA: [422, "Informe por que a necessidade não foi executada."],
  // Só no login simulado: no projeto real quem responde é o Supabase Auth.
  CREDENCIAIS_INVALIDAS: [401, "E-mail ou senha incorretos."],
};

export class ErroApi extends Error {
  constructor(status, codigo, mensagem) {
    super(mensagem);
    this.name = "ErroApi";
    this.status = status;
    this.codigo = codigo;
    this.mensagem = mensagem;
  }
}

/** Cria um ErroApi pelo código. `mensagem` troca o texto padrão (ex.: ACESSO_NEGADO do desfecho). */
export function erroApi(codigo, mensagem) {
  const [status, padrao] = ERROS[codigo] || [400, "Confira os dados enviados."];
  return new ErroApi(status, codigo, mensagem || padrao);
}
