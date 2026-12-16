"use client";

import { useId, useRef, useState } from "react";
import { registrarDesfecho } from "@/lib/exemplos/api";
import { diaSP, horaSP } from "@/lib/exemplos/tempo";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Cartao from "@/components/ui/Cartao";
import BaixarAnexo from "@/components/ui/BaixarAnexo";
import Categoria, { CATEGORIAS } from "@/components/ui/Categoria";
import ConfirmarDeslizando from "@/components/ui/ConfirmarDeslizando";
import Icone from "@/components/ui/Icone";
import MensagemErro from "@/components/ui/MensagemErro";
import Pilula from "@/components/ui/Pilula";
import { primeiroNome, quandoTexto } from "@/components/pais/formatar";

const PILULA = {
  atrasada: { situacao: "atrasada" },
  proxima: { situacao: "pendente", rotulo: "Em breve" },
  pendente: { situacao: "pendente" },
  suspensa: { situacao: "suspensa" },
  atendida: { situacao: "atendida" },
  nao_executada: { situacao: "nao_executada" },
};

/**
 * Uma necessidade da tela Agora (RF13, RF18, RF20). `estado`: atrasada | proxima | pendente | suspensa | atendida | nao_executada.
 * Atrasada tem a borda laranja pulsando; "Atendida" é por arraste; "Não executada" pede a justificativa.
 * aoResolver(resultado) avisa a tela depois que o desfecho foi gravado. aoConflito(item, erro) é chamado no 409 e no 404 (a tela avisa e recarrega).
 */
export default function NecessidadeCartao({ item, hoje, aoResolver, aoConflito }) {
  const { crianca, necessidade: n, estado } = item;
  const idJustificativa = useId();
  const campo = useRef(null);
  const [abrindo, setAbrindo] = useState(false);
  const [retorno, setRetorno] = useState(false);
  const [justificativa, setJustificativa] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);
  const aberta = estado === "atrasada" || estado === "proxima" || estado === "pendente";
  const medicacao = n.categoria === "medicacao";
  const nome = primeiroNome(crianca.nome);
  const suspensa = estado === "suspensa";
  const horario = diaSP(n.previsto_para) === hoje ? horaSP(n.previsto_para) : quandoTexto(n.previsto_para, hoje);

  // 409 (já tem resultado) e 404 (a necessidade saiu da agenda): a tela avisa na página e recarrega a lista.
  const conflito = (e) => e.codigo === "JA_REGISTRADA" || e.codigo === "NECESSIDADE_NAO_ENCONTRADA";

  async function atender() {
    setErro(null);
    setEnviando(true);
    try {
      const r = await registrarDesfecho(n.id, { resultado: "atendida" });
      aoResolver({ item, resultado: "atendida", registro: r });
    } catch (e) {
      if (conflito(e)) aoConflito?.(item, e);
      throw e; // o ConfirmarDeslizando mostra a mensagem e devolve o botão
    } finally {
      setEnviando(false);
    }
  }

  async function naoExecutada(e) {
    e.preventDefault();
    if (enviando) return;
    setErro(null);
    setEnviando(true);
    try {
      // Sem justificativa a API responde JUSTIFICATIVA_OBRIGATORIA (422) e nada é gravado.
      const r = await registrarDesfecho(n.id, { resultado: "nao_executada", justificativa });
      aoResolver({ item, resultado: "nao_executada", registro: r });
    } catch (err) {
      setErro(err);
      if (conflito(err)) aoConflito?.(item, err);
      else if (err.codigo === "JUSTIFICATIVA_OBRIGATORIA") campo.current?.focus();
    } finally {
      setEnviando(false);
    }
  }

  const destaque = estado === "atrasada" ? "atrasada" : undefined;
  const classe = ["sb-agora", estado === "proxima" && "sb-agora--proxima", estado === "suspensa" && "sb-agora--suspensa"].filter(Boolean).join(" ");
  const rotuloCategoria = CATEGORIAS[n.categoria]?.rotulo ?? "Necessidade";

  return (
    <Cartao como="li" id={`necessidade-${n.id}`} tabIndex={-1} destaque={destaque} className={classe} data-estado={estado} data-necessidade={n.id}>
      <div className="sb-agora__topo">
        <Categoria categoria={n.categoria} />
        <div className="sb-agora__quem">
          <p className="sb-agora__hora"><time dateTime={n.previsto_para}>{horario}</time></p>
          <h3 className="sb-agora__crianca">{crianca.nome}</h3>
        </div>
        <Pilula {...PILULA[estado]} grande={estado === "atrasada"} />
      </div>

      <div className="sb-agora__corpo">
        <p className="sb-agora__categoria">{rotuloCategoria}</p>
        {medicacao && (
          <p className="sb-agora__remedio">
            <span className="sb-agora__medicamento">{n.medicamento}</span>
            <span className="sb-agora__dose">Dose: {n.dose}</span>
          </p>
        )}
        <p className="sb-agora__descricao">{n.descricao}</p>
        {medicacao && n.receita_path && <BaixarAnexo criancaId={crianca.id} tipo="receita" registroId={n.id} />}
        {n.prioridade === "alta" && <p className="sb-agora__meta">Prioridade alta</p>}

        {suspensa && (
          <p className="sb-evento__ausencia">
            <Icone nome="ausencia" tamanho={18} />
            <span>Ausência avisada para este horário. Se {nome} voltou antes, registre o atendimento sem alterar a ausência.</span>
          </p>
        )}
        {estado === "atendida" && (
          <p className="sb-agora__meta">Atendida{n.atendida_em ? ` às ${horaSP(n.atendida_em)}` : ""}.</p>
        )}
        {estado === "nao_executada" && (
          <p className="sb-evento__justificativa">
            <strong>Por quê:</strong> {n.justificativa}
          </p>
        )}
      </div>

      {suspensa && (
        <BotaoAdesivo variante="discreto" aria-expanded={retorno} disabled={enviando} onClick={() => setRetorno(!retorno)}>
          {retorno ? "Voltar" : "Registrar atendimento após retorno antecipado"}
        </BotaoAdesivo>
      )}
      {((aberta && !abrindo) || (suspensa && retorno)) && (
        <div className="sb-agora__acoes">
          <ConfirmarDeslizando
            rotulo={medicacao ? `Arraste: ${nome} tomou` : "Arraste: atendida"}
            rotuloConfirmado="Atendida"
            rotuloAcessivel={`Marcar como atendida: ${rotuloCategoria} de ${crianca.nome}, ${horario}. Arraste ou ative o botão`}
            aoConfirmar={atender}
            desabilitado={enviando}
          />
          {aberta && (
            <BotaoAdesivo id={`nao-executada-${n.id}`} icone="fechar" disabled={enviando} onClick={() => { setAbrindo(true); setTimeout(() => campo.current?.focus(), 0); }}>
              Não executada<span className="sb-so-leitor">: {rotuloCategoria} de {nome}</span>
            </BotaoAdesivo>
          )}
        </div>
      )}

      {aberta && abrindo && (
        <form className="sb-formulario sb-agora__justificativa" onSubmit={naoExecutada} noValidate>
          <label htmlFor={idJustificativa}>
            Por que não foi executada? (obrigatório)
            <textarea
              id={idJustificativa} ref={campo} name="justificativa" value={justificativa} required
              aria-invalid={erro?.codigo === "JUSTIFICATIVA_OBRIGATORIA" ? "true" : undefined}
              onChange={(e) => setJustificativa(e.target.value)}
            />
          </label>
          <p className="sb-agora__meta">O registro fica com o seu nome e o horário. O resultado não pode ser trocado depois.</p>
          {erro && <MensagemErro erro={erro} />}
          <div className="sb-formulario__acoes">
            <BotaoAdesivo type="submit" variante="primario" disabled={enviando}>{enviando ? "Salvando…" : "Salvar justificativa"}</BotaoAdesivo>
            <BotaoAdesivo
              onClick={() => {
                setAbrindo(false); setErro(null); setJustificativa("");
                setTimeout(() => document.getElementById(`nao-executada-${n.id}`)?.focus(), 0);
              }}
              disabled={enviando}
            >
              Voltar
            </BotaoAdesivo>
          </div>
        </form>
      )}
    </Cartao>
  );
}
