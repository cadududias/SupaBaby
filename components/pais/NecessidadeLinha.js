import Cartao from "@/components/ui/Cartao";
import BaixarAnexo from "@/components/ui/BaixarAnexo";
import Categoria, { CATEGORIAS } from "@/components/ui/Categoria";
import Icone from "@/components/ui/Icone";
import Pilula from "@/components/ui/Pilula";
import { horaSP } from "@/lib/exemplos/tempo";

const PRIORIDADE = { baixa: "Prioridade baixa", normal: "Prioridade normal", alta: "Prioridade alta" };

/**
 * Uma necessidade do dia (RF14): pílula de situação e, na não executada, a justificativa.
 * A situação "suspensa" não aparece como pílula para os pais (04-layout, seção 1, item 4): a ausência explica.
 * `ausencia` é o aviso de ausência que cobre o horário (para mostrar o motivo).
 */
export default function NecessidadeLinha({ necessidade: n, ausencia }) {
  const suspensa = n.situacao === "suspensa";
  return (
    <Cartao como="li" className="sb-evento">
      <Categoria categoria={n.categoria} />
      <div className="sb-evento__corpo">
        <p className="sb-evento__hora"><time dateTime={n.previsto_para}>{horaSP(n.previsto_para)}</time></p>
        <p className="sb-evento__titulo">{CATEGORIAS[n.categoria]?.rotulo ?? "Necessidade"}</p>
        {n.categoria === "medicacao" && (
          <p><strong>{n.medicamento}</strong>, dose {n.dose}</p>
        )}
        <p>{n.descricao}</p>
        <p className="sb-evento__meta">
          {PRIORIDADE[n.prioridade]}
          {n.recorrencia_id != null && <> · vem de uma repetição</>}
        </p>
        {n.receita_path && <BaixarAnexo criancaId={n.crianca_id} tipo="receita" registroId={n.id} />}
        {suspensa ? (
          <p className="sb-evento__ausencia">
            <Icone nome="ausencia" tamanho={18} />
            <span>Criança ausente neste horário{ausencia ? `: ${ausencia.motivo}` : ""}</span>
          </p>
        ) : (
          <Pilula situacao={n.situacao} />
        )}
        {n.situacao === "nao_executada" && n.justificativa && (
          <p className="sb-evento__justificativa"><strong>Por quê:</strong> {n.justificativa}</p>
        )}
      </div>
    </Cartao>
  );
}
