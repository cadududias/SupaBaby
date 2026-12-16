import Link from "next/link";
import Icone from "./Icone";

/**
 * Botão com cara de adesivo (contorno de 2 px e sombra deslocada, sem vidro).
 * variante: primario | secundario (padrão) | destaque | perigo | discreto
 * selecionado: quando é boolean, vira botão de alternância com aria-pressed (categorias, dias da semana).
 * href: renderiza um link com o mesmo visual.
 */
export default function BotaoAdesivo({
  children,
  variante = "secundario",
  icone,
  selecionado,
  grande = false,
  bloco = false,
  href,
  type = "button",
  className = "",
  ...resto
}) {
  const classes = [
    "sb-botao",
    variante !== "secundario" && `sb-botao--${variante}`,
    grande && "sb-botao--grande",
    bloco && "sb-botao--bloco",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  const conteudo = (
    <>
      {icone && <Icone nome={icone} tamanho={22} />}
      <span>{children}</span>
    </>
  );
  if (href) {
    return (
      <Link href={href} className={classes} {...resto}>
        {conteudo}
      </Link>
    );
  }
  return (
    <button
      type={type}
      className={classes}
      aria-pressed={typeof selecionado === "boolean" ? selecionado : undefined}
      {...resto}
    >
      {conteudo}
    </button>
  );
}
