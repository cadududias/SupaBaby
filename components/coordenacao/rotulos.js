// Rótulos da área da coordenação.
export const FAIXAS = [
  { valor: "bercario_1", rotulo: "Berçário I" },
  { valor: "bercario_2", rotulo: "Berçário II" },
  { valor: "maternal_1", rotulo: "Maternal I" },
];

export const rotuloFaixa = (valor) => FAIXAS.find((f) => f.valor === valor)?.rotulo ?? valor;

export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
