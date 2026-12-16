/** Rostinhos do humor (04-layout, 4.3). Desenho simples em SVG; o nome do humor vem sempre escrito ao lado. */
const BOCAS = {
  feliz: "M8 14Q12 19 16 14",
  tranquilo: "M9 15.5H15",
  choroso: "M8.5 17Q12 13 15.5 17",
  irritado: "M9 16.5H15",
  sonolento: "M10 16A2 2 0 1 0 14 16A2 2 0 1 0 10 16Z",
};
const OLHOS = {
  feliz: "M8.5 10Q9.5 8.5 10.5 10M13.5 10Q14.5 8.5 15.5 10",
  tranquilo: "M9 10v1M15 10v1",
  choroso: "M9 10v1M15 10v1M8.5 12.5v2.5M15.5 12.5v2.5",
  irritado: "M8 8.5L11 10M16 8.5L13 10M9.5 11.5v.5M14.5 11.5v.5",
  sonolento: "M8 10.5H11M13 10.5H16",
};

export const HUMORES = [
  { valor: "feliz", rotulo: "Feliz" },
  { valor: "tranquilo", rotulo: "Tranquilo" },
  { valor: "choroso", rotulo: "Choroso" },
  { valor: "irritado", rotulo: "Irritado" },
  { valor: "sonolento", rotulo: "Sonolento" },
];

export default function Rostinho({ humor, tamanho = 40 }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" />
      <path d={OLHOS[humor]} />
      <path d={BOCAS[humor]} />
    </svg>
  );
}
