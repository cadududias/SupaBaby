"use client";

import { useRef, useState } from "react";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Cartao from "@/components/ui/Cartao";
import Categoria, { CATEGORIAS } from "@/components/ui/Categoria";
import MensagemErro from "@/components/ui/MensagemErro";
import { dataBR } from "./formatar";
import { diaHoraTexto, diasTexto } from "./calendario";

export const AVISO_HORARIOS_IGNORADOS =
  "Já existe um registro desse medicamento nesses horários. A série não criou outra dose. Confira o registro na agenda.";

const STATUS = {
  ativa: { rotulo: "Ativa" },
  pausada: { rotulo: "Pausada" },
  cancelada: { rotulo: "Cancelada" },
};

/**
 * Uma repetição (RF17): regra, situação e as ações pausar/retomar, editar e cancelar.
 * Mostra o aviso de horarios_ignorados (dias e horários que já tinham o mesmo medicamento).
 * `aoMudarStatus(serie, status)` devolve uma promessa; o erro vira mensagem aqui.
 */
export default function CartaoRecorrencia({ serie, aoMudarStatus, aoEditar, ocupado }) {
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState(null);
  const [trabalhando, setTrabalhando] = useState(false);
  const botaoCancelar = useRef(null);
  const grupoConfirma = useRef(null);
  const cancelada = serie.status === "cancelada";
  const ignorados = serie.horarios_ignorados ?? [];

  async function mudar(status) {
    setErro(null);
    setTrabalhando(true);
    try {
      await aoMudarStatus(serie, status);
      setConfirmando(false);
    } catch (err) {
      setErro(err);
    } finally {
      setTrabalhando(false);
    }
  }

  const nome = CATEGORIAS[serie.categoria]?.rotulo ?? "Necessidade";
  const periodo = serie.data_fim
    ? `de ${dataBR(serie.data_inicio)} até ${dataBR(serie.data_fim)}`
    : `a partir de ${dataBR(serie.data_inicio)}, sem data final`;
  return (
    <Cartao como="li" className={`sb-recorrencia${cancelada ? " sb-recorrencia--cancelada" : ""}`}>
      <div className="sb-recorrencia__cabeca">
        <Categoria categoria={serie.categoria} comRotulo />
        <span className={`sb-etiqueta sb-etiqueta--${serie.status}`}>{STATUS[serie.status]?.rotulo ?? serie.status}</span>
      </div>
      <h3 className="sb-recorrencia__titulo">{serie.categoria === "medicacao" ? `${serie.medicamento}, dose ${serie.dose}` : nome}</h3>
      <p>{serie.descricao}</p>
      <dl className="sb-lista-def">
        <dt>Horários</dt>
        <dd>{[...serie.horarios].sort().join(", ")}</dd>
        <dt>Dias</dt>
        <dd>{diasTexto(serie.dias_semana)}</dd>
        <dt>Período</dt>
        <dd>{periodo}</dd>
        <dt>Prioridade</dt>
        <dd>{{ baixa: "Baixa", normal: "Normal", alta: "Alta" }[serie.prioridade] ?? serie.prioridade}</dd>
      </dl>

      {ignorados.length > 0 && (
        <MensagemErro tipo="aviso" mensagem={AVISO_HORARIOS_IGNORADOS}>
          <ul className="sb-ignorados" aria-label="Dias e horários sem dose nova">
            {ignorados.map((h) => (
              <li key={h}><time dateTime={h}>{diaHoraTexto(h)}</time></li>
            ))}
          </ul>
        </MensagemErro>
      )}
      {erro && <MensagemErro erro={erro} />}

      {cancelada ? (
        <p className="sb-recorrencia__fim">Esta repetição foi cancelada e não pode mais ser alterada.</p>
      ) : confirmando ? (
        <div ref={grupoConfirma} tabIndex={-1} className="sb-recorrencia__confirma" role="group" aria-label="Confirmar o cancelamento">
          <p>Cancelar esta repetição? Ela não pode ser retomada e as necessidades futuras dela somem. O histórico fica.</p>
          <div className="sb-formulario__acoes">
            <BotaoAdesivo variante="perigo" icone="fechar" disabled={trabalhando} onClick={() => mudar("cancelada")}>
              {trabalhando ? "Cancelando…" : "Sim, cancelar a repetição"}
            </BotaoAdesivo>
            <BotaoAdesivo onClick={() => { setConfirmando(false); setTimeout(() => botaoCancelar.current?.focus(), 0); }} disabled={trabalhando}>Voltar</BotaoAdesivo>
          </div>
        </div>
      ) : (
        <div className="sb-formulario__acoes">
          {serie.status === "ativa" ? (
            <BotaoAdesivo icone="relogio" disabled={trabalhando || ocupado} onClick={() => mudar("pausada")}>Pausar</BotaoAdesivo>
          ) : (
            <BotaoAdesivo icone="repetir" disabled={trabalhando || ocupado} onClick={() => mudar("ativa")}>Retomar</BotaoAdesivo>
          )}
          <BotaoAdesivo icone="editar" disabled={trabalhando || ocupado} onClick={() => aoEditar(serie)}>
            Editar<span className="sb-so-leitor"> repetição</span>
          </BotaoAdesivo>
          <BotaoAdesivo ref={botaoCancelar} variante="perigo" icone="fechar" disabled={trabalhando || ocupado} onClick={() => { setConfirmando(true); setTimeout(() => grupoConfirma.current?.focus(), 0); }}>
            Cancelar<span className="sb-so-leitor"> repetição</span>
          </BotaoAdesivo>
        </div>
      )}
    </Cartao>
  );
}
