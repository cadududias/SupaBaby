"use client";

import { useAvisos } from "@/components/acesso/avisos";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { agora } from "@/lib/exemplos/api";
import { ANTECEDENCIA_ALERTA_MIN, horaSP } from "@/lib/exemplos/tempo";
import Cartao from "@/components/ui/Cartao";
import Carregando from "@/components/ui/Carregando";
import MensagemErro from "@/components/ui/MensagemErro";
import NecessidadeCartao from "@/components/cuidador/NecessidadeCartao";
import { AGORA_ATUALIZA_MS, carregarPainel, listarItens, ordenarAgora } from "@/components/cuidador/painel";
import useCarga from "@/components/pais/useCarga";

const TEXTO_CONFIRMADO = { atendida: "marcada como atendida", nao_executada: "marcada como não executada" };

export default function Agora() {
  const painel = useCarga(carregarPainel, "painel");
  const { recarregar, definir } = painel;
  useAvisos(recarregar);
  const [relogio, setRelogio] = useState(() => agora());
  const [confirmacao, setConfirmacao] = useState("");
  const [conflito, setConflito] = useState(null);
  const campoConfirmacao = useRef(null);

  // Recalcula atrasos com o relógio e reconsulta a lista de tempos em tempos.
  useEffect(() => {
    const t = setInterval(() => {
      if (document.hidden) return;
      setRelogio(agora());
      recarregar({ silencioso: true });
    }, AGORA_ATUALIZA_MS);
    return () => clearInterval(t);
  }, [recarregar]);

  const aoResolver = useCallback(({ item, resultado, registro }) => {
    // Atualiza só esta necessidade: o botão some na hora e a lista se reordena.
    definir((d) =>
      d?.map((p) => ({
        ...p,
        necessidades: p.necessidades.map((n) =>
          n.id === item.necessidade.id
            ? {
                ...n, situacao: registro.situacao, status: registro.situacao, atendida_em: registro.atendida_em,
                justificativa: registro.justificativa, nao_executada_em: registro.nao_executada_em,
              }
            : n,
        ),
      })) ?? d,
    );
    setConflito(null);
    setConfirmacao(`${horaSP(agora())}: ${item.crianca.nome}, ${item.necessidade.descricao}, ${TEXTO_CONFIRMADO[resultado]}.`);
    // O cartão sai da lista e leva o foco junto: o foco vai para a confirmação. A recarga troca o "bilhete" e
    // descarta qualquer resposta mais velha que ainda estivesse a caminho (ela desfaria o registro na tela).
    setTimeout(() => campoConfirmacao.current?.focus(), 0);
    recarregar({ silencioso: true });
  }, [definir, recarregar]);

  // JA_REGISTRADA (409) ou necessidade que saiu da agenda (404): a explicação fica na página, porque o cartão muda de lugar.
  const aoConflito = useCallback((item, erro) => {
    setConfirmacao("");
    setConflito({ item, erro });
    setTimeout(() => campoConfirmacao.current?.focus(), 0);
    recarregar({ silencioso: true });
  }, [recarregar]);

  const { abertas, registradas, semCriancas } = useMemo(() => {
    const itens = listarItens(painel.dados ?? [], relogio);
    return {
      abertas: ordenarAgora(itens.filter((i) => !["atendida", "nao_executada"].includes(i.estado))),
      registradas: ordenarAgora(itens.filter((i) => ["atendida", "nao_executada"].includes(i.estado))),
      semCriancas: (painel.dados ?? []).length === 0,
    };
  }, [painel.dados, relogio]);

  const atrasadas = abertas.filter((i) => i.estado === "atrasada").length;

  return (
    <main className="sb-pagina" aria-labelledby="titulo-agora">
      <div>
        <h1 id="titulo-agora">Agora</h1>
        <p>Hoje até {horaSP(relogio)}.</p>
      </div>

      {painel.carregando && <Carregando rotulo="Buscando as necessidades…" bloco />}
      {painel.erro && <MensagemErro erro={painel.erro} aoTentarDeNovo={() => painel.recarregar()} />}

      {painel.dados && semCriancas && (
        <Cartao como="div" className="sb-vazio">
          <p><strong>Você ainda não tem turma.</strong></p>
          <p>Quando a coordenação atribuir uma turma a você, as necessidades do dia aparecem aqui.</p>
        </Cartao>
      )}

      {painel.dados && !semCriancas && (
        <>
          <p className="sb-agora__resumo" role="status">
            {atrasadas > 0
              ? `${atrasadas === 1 ? "1 necessidade em atraso" : `${atrasadas} necessidades em atraso`}.`
              : abertas.some((i) => i.estado !== "suspensa") ? "Nada em atraso." : "Nada a fazer agora."}
            {" "}O aviso de horário começa {ANTECEDENCIA_ALERTA_MIN} minutos antes.
          </p>
          <p className="sb-agora__confirmacao" role="status" tabIndex={-1} ref={campoConfirmacao}>{confirmacao}</p>
          {conflito && (
            <MensagemErro erro={conflito.erro}>
              <p>
                {conflito.item.crianca.nome}, {conflito.item.necessidade.descricao}:{" "}
                {conflito.erro.codigo === "JA_REGISTRADA"
                  ? "outra pessoa já registrou o resultado. A lista foi atualizada."
                  : "esta necessidade não está mais na agenda. A lista foi atualizada."}
              </p>
            </MensagemErro>
          )}

          {abertas.length === 0 ? (
            <Cartao como="div" className="sb-vazio"><p>Nenhuma necessidade aberta hoje.</p></Cartao>
          ) : (
            <>
            <h2 className="sb-so-leitor">Necessidades abertas, atrasadas primeiro</h2>
            <ol className="sb-lista-agora">
              {abertas.map((item) => (
                <NecessidadeCartao key={item.necessidade.id} item={item} aoResolver={aoResolver} aoConflito={aoConflito} />
              ))}
            </ol>
            </>
          )}

          {registradas.length > 0 && (
            <section className="sb-secao" aria-labelledby="titulo-registradas">
              <h2 id="titulo-registradas">Já registradas hoje</h2>
              <ol className="sb-lista-agora">
                {registradas.map((item) => (
                  <NecessidadeCartao key={item.necessidade.id} item={item} aoResolver={aoResolver} aoConflito={aoConflito} />
                ))}
              </ol>
            </section>
          )}
        </>
      )}
    </main>
  );
}
