import { useId } from "react";

/**
 * Cartão com cantos redondos.
 * titulo: se existir, vira o cabeçalho (h2 por padrão) e rotula a seção.
 * acoes: nó React alinhado à direita do cabeçalho.
 * destaque: "atrasada" (borda laranja pulsando, RF20) ou "alerta" (ocorrência).
 * como: elemento HTML ("section" por padrão; use "li" dentro de listas e "div" para blocos sem título).
 */
export default function Cartao({
  titulo,
  acoes,
  destaque,
  como: Tag = "section",
  nivelTitulo: Titulo = "h2",
  className = "",
  children,
  ...resto
}) {
  const idTitulo = useId();
  const classes = ["sb-cartao", destaque && `sb-cartao--${destaque}`, className].filter(Boolean).join(" ");
  return (
    <Tag className={classes} aria-labelledby={titulo && Tag === "section" ? idTitulo : undefined} {...resto}>
      {(titulo || acoes) && (
        <div className="sb-cartao__cabeca">
          {titulo && <Titulo id={idTitulo}>{titulo}</Titulo>}
          {acoes && <div className="sb-cartao__acoes">{acoes}</div>}
        </div>
      )}
      {children}
    </Tag>
  );
}
