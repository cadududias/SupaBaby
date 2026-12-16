export const textoSuspensas = (n) =>
  n === 0
    ? "Nenhuma necessidade pendente cai neste período."
    : n === 1
      ? "1 necessidade pendente fica suspensa neste período."
      : `${n} necessidades pendentes ficam suspensas neste período.`;
