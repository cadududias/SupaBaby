"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icone from "./Icone";

/** Decide se o item é o da página atual. O item "/coordenacao" só vale na rota exata. */
export function itemAtivo(href, caminho, exato = false) {
  if (!caminho) return false;
  if (caminho === href) return true;
  return !exato && caminho.startsWith(href + "/");
}

/**
 * Item de barra: link com ícone, rótulo e contador opcional.
 * `ativo` (href) força o item ativo; sem ele, usa a rota atual.
 * `aoNavegar(item, evento)` deixa a tela interceptar o clique (usado em /componentes).
 */
export default function ItemDeBarra({ item, classe, ativo, aoNavegar, exato, comContador = true }) {
  const caminho = usePathname();
  const atual = ativo !== undefined ? ativo === item.href : itemAtivo(item.href, caminho, exato);
  const temContador = comContador && typeof item.contador === "number" && item.contador > 0;
  return (
    <Link
      href={item.href}
      className={classe}
      aria-current={atual ? "page" : undefined}
      onClick={aoNavegar ? (e) => aoNavegar(item, e) : undefined}
    >
      <Icone nome={item.icone} tamanho={classe.includes("inferior") ? 24 : 22} />
      <span>{item.rotulo}</span>
      {temContador && (
        <span className="sb-contador">
          <span aria-hidden="true">{item.contador}</span>
          <span className="sb-so-leitor">{`, ${item.contador} ${item.contadorRotulo ?? (item.contador === 1 ? "pendente" : "pendentes")}`}</span>
        </span>
      )}
    </Link>
  );
}
