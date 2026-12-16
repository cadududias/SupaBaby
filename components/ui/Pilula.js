import Icone from "./Icone";

/** As 4 situações da necessidade (RF14) mais a atrasada (RF20, alerta de horário). */
export const SITUACOES = {
  pendente: { rotulo: "Pendente", icone: "relogio" },
  atendida: { rotulo: "Atendida", icone: "visto" },
  nao_executada: { rotulo: "Não executada", icone: "fechar" },
  suspensa: { rotulo: "Suspensa", icone: "ausencia" },
  atrasada: { rotulo: "Em atraso", icone: "alerta" },
};

/**
 * Pílula de situação: sempre com ícone e rótulo, nunca só cor.
 * `situacao` vem de necessidades_situacao (pendente, atendida, nao_executada, suspensa).
 * Use "atrasada" quando o alerta de horário (RF20) disser que passou da previsão.
 * Para os pais, a tela decide se mostra "suspensa" (04-layout, seção 1, item 4).
 */
export default function Pilula({ situacao, rotulo, grande = false, className = "" }) {
  const dados = SITUACOES[situacao];
  if (!dados) return null;
  const classes = ["sb-pilula", `sb-pilula--${situacao}`, grande && "sb-pilula--grande", className]
    .filter(Boolean)
    .join(" ");
  return (
    <span className={classes} data-situacao={situacao}>
      <Icone nome={dados.icone} tamanho={grande ? 22 : 18} espessura={2.4} />
      <span>{rotulo || dados.rotulo}</span>
    </span>
  );
}
