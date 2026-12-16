import Icone from "./Icone";

/** As 6 categorias de necessidade (RF15), cada uma com cor própria, ícone e rótulo. */
export const CATEGORIAS = {
  alimentacao: { rotulo: "Alimentação", icone: "alimentacao" },
  leite_materno: { rotulo: "Leite materno", icone: "leite" },
  medicacao: { rotulo: "Medicação", icone: "remedio" },
  higiene: { rotulo: "Higiene", icone: "fralda" },
  sono: { rotulo: "Sono", icone: "sono" },
  outros: { rotulo: "Outros", icone: "roupa" },
};

/** Círculo colorido com o ícone da categoria. Com `comRotulo`, mostra o nome ao lado. */
export default function Categoria({ categoria, comRotulo = false, tamanho = 22 }) {
  const dados = CATEGORIAS[categoria] || CATEGORIAS.outros;
  const circulo = (
    <span className={`sb-categoria sb-categoria--${CATEGORIAS[categoria] ? categoria : "outros"}`}>
      <Icone nome={dados.icone} tamanho={tamanho} />
    </span>
  );
  if (!comRotulo) {
    return (
      <span className="sb-categoria-etiqueta">
        {circulo}
        <span className="sb-so-leitor">{dados.rotulo}</span>
      </span>
    );
  }
  return (
    <span className="sb-categoria-etiqueta">
      {circulo}
      <span>{dados.rotulo}</span>
    </span>
  );
}
