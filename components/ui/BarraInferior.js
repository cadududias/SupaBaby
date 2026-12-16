import ItemDeBarra from "./ItemDeBarra";

/**
 * Barra inferior de pais e cuidador: exatamente 4 itens, rótulo sempre visível.
 * itens: [{ href, rotulo, icone, contador? }]. Veja ITENS_PAIS e ITENS_CUIDADOR em menus.js.
 * Dica: a página precisa da classe `sb-com-barra-inferior` para não ficar atrás da barra.
 */
export default function BarraInferior({ itens, ativo, aoNavegar, rotulo = "Navegação principal" }) {
  return (
    <nav className="sb-barra-inferior" aria-label={rotulo}>
      <ul role="list">
        {itens.slice(0, 4).map((item) => (
          <li key={item.href}>
            <ItemDeBarra item={item} classe="sb-item-inferior" ativo={ativo} aoNavegar={aoNavegar} />
          </li>
        ))}
      </ul>
    </nav>
  );
}
