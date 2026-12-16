import Cartao from "@/components/ui/Cartao";
import Categoria, { CATEGORIAS } from "@/components/ui/Categoria";
import Icone from "@/components/ui/Icone";
import Pilula from "@/components/ui/Pilula";
import { horaSP } from "@/lib/exemplos/tempo";
import { TIPOS, lerNecessidade, lerOcorrencia } from "./eventos";

function Bolinha({ evento }) {
  if (evento.tipo === "necessidade") {
    const { categoria } = evento.necessidade ?? lerNecessidade(evento.resumo);
    return <Categoria categoria={categoria} />;
  }
  const t = TIPOS[evento.tipo] ?? TIPOS.necessidade;
  return (
    <span className={`sb-categoria sb-categoria--${t.cor}`}>
      <Icone nome={t.icone} tamanho={22} />
    </span>
  );
}

function Corpo({ evento }) {
  const t = TIPOS[evento.tipo] ?? { rotulo: "Registro" };
  if (evento.tipo === "necessidade") {
    const n = evento.necessidade ?? lerNecessidade(evento.resumo);
    return (
      <>
        <p className="sb-evento__titulo">{n.categoria ? CATEGORIAS[n.categoria].rotulo : t.rotulo}</p>
        {n.descricao && <p>{n.descricao}</p>}
        {/* "suspensa" não aparece para os pais (04-layout): a ausência avisada explica o horário. */}
        {n.situacao === "suspensa" ? (
          <p className="sb-evento__ausencia"><Icone nome="ausencia" tamanho={18} /> Criança ausente neste horário</p>
        ) : (
          n.situacao && <Pilula situacao={n.situacao} />
        )}
        {n.justificativa && <p className="sb-evento__justificativa"><strong>Por quê:</strong> {n.justificativa}</p>}
      </>
    );
  }
  if (evento.tipo === "ocorrencia") {
    const o = lerOcorrencia(evento.resumo);
    return (
      <>
        <p className="sb-evento__titulo">{t.rotulo}: {o.tipo}</p>
        {o.descricao && <p>{o.descricao}</p>}
      </>
    );
  }
  return (
    <>
      <p className="sb-evento__titulo">{t.rotulo}</p>
      <p>{evento.resumo || (evento.tipo === "sono" ? "Em andamento" : "")}</p>
    </>
  );
}

/** Um cartão da linha do tempo: bolinha com ícone, horário em São Paulo e resumo (RF11). */
export default function EventoCartao({ evento, destaque }) {
  return (
    <Cartao como="li" destaque={destaque} className="sb-evento">
      <Bolinha evento={evento} />
      <div className="sb-evento__corpo">
        <p className="sb-evento__hora">
          <time dateTime={evento.momento}>{horaSP(evento.momento)}</time>
        </p>
        <Corpo evento={evento} />
      </div>
    </Cartao>
  );
}
