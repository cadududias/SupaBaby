export const AVISO_HORARIOS_IGNORADOS =
  "Já existe um registro desse medicamento nesses horários. A série não criou outra dose. Confira o registro na agenda.";

export function avisoRecorrencia(serie, acao) {
  const ignorados = serie.horarios_ignorados ?? [];
  const titulo = `Repetição ${acao}.`;
  if (ignorados.length) return { mensagem: `${titulo} ${AVISO_HORARIOS_IGNORADOS}`, ignorados };
  if (serie.status === "pausada") return { mensagem: `${titulo} Nenhuma necessidade nova é criada até você retomar.` };
  if (serie.status === "cancelada") return { mensagem: `${titulo} O histórico foi preservado.` };
  return { mensagem: `${titulo} Confira os próximos horários na agenda.` };
}
