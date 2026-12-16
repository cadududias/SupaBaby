import ItemDeBarra from "./ItemDeBarra";

/**
 * Barra lateral da coordenação (computador primeiro). Em tela estreita vira uma faixa rolável no topo.
 * itens: [{ href, rotulo, icone, contador? }] (ITENS_COORDENACAO em menus.js, com os contadores preenchidos pela tela).
 * rodape: nó React no fim da barra, para o botão "Sair" e o nome da pessoa.
 * Dica: a página precisa da classe `sb-com-barra-lateral` para deixar o espaço da barra.
 */
export default function BarraLateral({ itens, ativo, aoNavegar, rodape, rotulo = "Navegação da coordenação" }) {
  return (
    <aside className="sb-barra-lateral">
      <div className="sb-barra-lateral__marca">
        <img src="/marca.svg" alt="SupaBaby" width="161" height="34" />
      </div>
      <nav aria-label={rotulo}>
        <ul role="list">
          {itens.map((item) => (
            <li key={item.href}>
              <ItemDeBarra item={item} classe="sb-item-lateral" ativo={ativo} aoNavegar={aoNavegar} exato={item.href === "/coordenacao"} />
            </li>
          ))}
        </ul>
      </nav>
      {rodape && <div className="sb-barra-lateral__rodape">{rodape}</div>}
    </aside>
  );
}
