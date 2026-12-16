// Ícones em SVG inline, sempre com currentColor para herdar a cor do controle.
// Os 9 primeiros são os da identidade visual 6 (também em public/icones/, que têm a cor fixa).
// Os demais vêm de prototipo/icones.js, porque a identidade não tem ícone de relógio, visto etc.
const CAMINHOS = {
  // Identidade visual 6
  agenda: "M3 5H21V21H3ZM3 10H21M8 3V7M16 3V7M8 15H10M14 15H16",
  alimentacao: "M2 11H22Q21 18 15 19H9Q3 17 2 11ZM8 21H16M13 11L19 3M6 4Q9 6 6 8",
  atividades: "M3 12H12V21H3ZM12 12L17 4L22 12ZM10 6.5A3.5 3.5 0 1 1 3 6.5A3.5 3.5 0 1 1 10 6.5ZM14 16H21V21H14Z",
  fralda: "M2 5H22V10Q22 20 14 20H10Q2 20 2 10ZM2 12Q9 12 9 20M22 12Q15 12 15 20M3 9H6M18 9H21",
  humor: "M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12ZM9 10v1M15 10v1M8 14Q12 19 16 14",
  inicio: "M3 11L12 3L21 11V20H15V14H9V20H3Z",
  necessidades: "M12 21L4 13C-3 5 7 0 12 7C17 0 27 5 20 13Z",
  sono: "M14 3A9 9 0 1 0 21 15Q11 16 14 3ZM19 4V9M16.5 6.5H21.5",
  turma: "M11 8A4 4 0 1 1 3 8A4 4 0 1 1 11 8ZM15 5Q22 8 15 12M1 20Q7 9 14 20M16 15Q21 15 23 20",
  // Do protótipo
  relogio: "M12 3a9 9 0 1 0 .01 18A9 9 0 0 0 12 3m0 4v5l3 2",
  visto: "M4 12l5 5L20 6",
  fechar: "m6 6 12 12M6 18 18 6",
  ausencia: "M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18m-11 3 4 5m0-5-4 5",
  alerta: "M10 4q2-3 4 0l8 14q1 3-2 3H4q-3 0-2-3ZM12 9v4m0 4v.1",
  info: "M12 3a9 9 0 1 0 .01 18A9 9 0 0 0 12 3m0 8v5m0-9v.1",
  leite: "m4 12 8-8 8 8-8 8q-2 2-4 0l-4-4q-2-2 0-4Zm5-5 8 8M14 5q1-2 3-2 4-4 4 2 2 2-2 5M6 11l2 2m0-5 2 2",
  remedio: "M4 12l8-8a5.65 5.65 0 0 1 8 8l-8 8a5.65 5.65 0 0 1-8-8Zm4-4 8 8",
  roupa: "m8 3-6 4 3 5 2-1v10h10V11l2 1 3-5-6-4q-4 6-8 0",
  sino: "M5 10a7 7 0 1 1 14 0q0 4 2 6.5Q22 18 19 18H5q-3 0-2-1.5Q5 14 5 10ZM10 21q2 2 4 0",
  pedidos: "M9 5H6q-2 0-2 2v12q0 2 2 2h12q2 0 2-2V7q0-2-2-2h-3M9 3h6v4H9zM8 14l3 3 5-6",
  mais: "M5 12h14M12 5v14",
  crianca: "M12 3c11 0 12 18 0 18S1 3 12 3m0 0q-4 5 1 4M8 11v1m8-1v1m-6 4q2 2 4 0",
  grupo: "M15 21v-2q0-5-6-5t-6 5v2M9 3a4 4 0 1 0 .01 8A4 4 0 0 0 9 3m8 1q5 3 0 7m1 4q4 1 3 6",
  sair: "M10 4H5q-2 0-2 2v12q0 2 2 2h5m-1-8h12m-5-5 5 5-5 5",
  direita: "m9 6 6 6-6 6",
  esquerda: "m15 6-6 6 6 6",
  repetir: "M17 2l4 4-4 4m4-4H7q-4 0-4 5m4 11-4-4 4-4m-4 4h14q4 0 4-5",
  editar: "m15 5 4 4m-2-6q1-1 2 0l2 2q1 1 0 2L8 20l-5 1 1-5Z",
};

export const NOMES_ICONES = Object.keys(CAMINHOS);

/** Ícone decorativo (aria-hidden) ou com `titulo` quando for a única informação do controle. */
export default function Icone({ nome, tamanho = 24, titulo, className = "", espessura = 2 }) {
  const d = CAMINHOS[nome];
  if (!d) return null;
  return (
    <svg
      className={`sb-icone ${className}`.trim()}
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={espessura}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={titulo ? "img" : undefined}
      aria-label={titulo || undefined}
      aria-hidden={titulo ? undefined : true}
      focusable="false"
    >
      <path d={d} />
    </svg>
  );
}
