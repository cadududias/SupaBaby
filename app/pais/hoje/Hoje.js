"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { agora, buscarAgenda, listarCriancas } from "@/lib/exemplos/api";
import { diaSP, horaSP, somaDias } from "@/lib/exemplos/regras-exemplo";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Cartao from "@/components/ui/Cartao";
import Carregando from "@/components/ui/Carregando";
import Icone from "@/components/ui/Icone";
import MensagemErro from "@/components/ui/MensagemErro";
import EventoCartao from "@/components/pais/EventoCartao";
import SeletorCrianca from "@/components/pais/SeletorCrianca";
import useCarga from "@/components/pais/useCarga";
import { TIPOS, chaveEvento, lerOcorrencia } from "@/components/pais/eventos";
import { diaPorExtenso, primeiroNome } from "@/components/pais/formatar";

const ATUALIZA_A_CADA_MS = 20000;

export default function Hoje() {
  const pedida = Number(useSearchParams().get("crianca")) || null;
  const [escolhida, setEscolhida] = useState(pedida);
  const [dia, setDia] = useState(null); // null = hoje
  const [modo, setModo] = useState("vivo");
  const hoje = diaSP(agora());
  const diaAtual = dia ?? hoje;

  const criancas = useCarga(() => listarCriancas(), "criancas");
  const lista = criancas.dados;
  const crianca = lista?.find((c) => c.id === escolhida) ?? lista?.[0] ?? null;

  const agenda = useCarga(
    () => (crianca ? buscarAgenda(crianca.id, diaAtual) : Promise.resolve(null)),
    `${crianca?.id}|${diaAtual}`,
  );

  // "Ao vivo": reconsulta a agenda de tempos em tempos (no T21 vira o evento do Realtime).
  const { recarregar } = agenda;
  const vivo = modo === "vivo" && crianca && diaAtual === hoje;
  useEffect(() => {
    if (!vivo) return undefined;
    const t = setInterval(() => recarregar({ silencioso: true }), ATUALIZA_A_CADA_MS);
    return () => clearInterval(t);
  }, [vivo, recarregar]);

  const { ocorrencias, eventos } = useMemo(() => {
    const todos = agenda.dados ?? [];
    return {
      ocorrencias: todos.filter((e) => e.tipo === "ocorrencia"),
      eventos: todos.filter((e) => e.tipo !== "ocorrencia"),
    };
  }, [agenda.dados]);
  // Resumo do dia: do início ao fim. Ao vivo: o mais recente primeiro.
  const ordenados = modo === "vivo" ? [...eventos].reverse() : eventos;
  const contagem = useMemo(() => {
    const c = {};
    for (const e of eventos) c[e.tipo] = (c[e.tipo] ?? 0) + 1;
    return Object.entries(c);
  }, [eventos]);

  return (
    <main className="sb-pagina" aria-labelledby="titulo-hoje">
      <div>
        <h1 id="titulo-hoje">Hoje</h1>
        <p>{diaPorExtenso(diaAtual)}</p>
      </div>

      {criancas.carregando && <Carregando rotulo="Buscando suas crianças…" bloco />}
      {criancas.erro && <MensagemErro erro={criancas.erro} aoTentarDeNovo={() => criancas.recarregar()} />}

      {lista && lista.length === 0 && (
        <Cartao titulo="Nenhuma criança por aqui">
          <p>Cadastre seu filho ou sua filha para acompanhar o dia na creche.</p>
          <BotaoAdesivo href="/pais/criancas" variante="primario" icone="mais">Cadastrar criança</BotaoAdesivo>
        </Cartao>
      )}

      {lista && lista.length > 0 && crianca && (
        <>
          <SeletorCrianca criancas={lista} selecionada={crianca.id} aoEscolher={setEscolhida} />
          {crianca.turma_id == null && (
            <MensagemErro tipo="aviso" mensagem={`${primeiroNome(crianca.nome)} está aguardando turma. A coordenação vai enturmar em breve.`} />
          )}

          <div className="sb-controles">
            <div className="sb-grupo" role="group" aria-label="Modo da linha do tempo">
              <BotaoAdesivo selecionado={modo === "vivo"} onClick={() => setModo("vivo")}>Ao vivo</BotaoAdesivo>
              <BotaoAdesivo selecionado={modo === "resumo"} onClick={() => setModo("resumo")}>Resumo do dia</BotaoAdesivo>
            </div>
            <div className="sb-grupo" role="group" aria-label="Escolher o dia">
              <BotaoAdesivo variante="discreto" icone="esquerda" aria-label="Dia anterior" onClick={() => setDia(somaDias(diaAtual, -1))}>
                <span className="sb-so-leitor">Dia anterior</span>
              </BotaoAdesivo>
              <BotaoAdesivo
                variante="discreto" icone="direita" aria-label="Próximo dia" disabled={diaAtual >= hoje}
                onClick={() => setDia(somaDias(diaAtual, 1) >= hoje ? null : somaDias(diaAtual, 1))}
              >
                <span className="sb-so-leitor">Próximo dia</span>
              </BotaoAdesivo>
              {diaAtual !== hoje && <BotaoAdesivo variante="discreto" onClick={() => setDia(null)}>Voltar para hoje</BotaoAdesivo>}
            </div>
          </div>

          {agenda.carregando && <Carregando rotulo="Carregando o dia…" bloco />}
          {agenda.erro && <MensagemErro erro={agenda.erro} aoTentarDeNovo={() => agenda.recarregar()} />}

          {agenda.dados && (
            <>
              {ocorrencias.length > 0 && (
                <Cartao titulo={ocorrencias.length > 1 ? "Ocorrências do dia" : "Ocorrência do dia"} destaque="alerta" className="sb-ocorrencia-fixa">
                  <ul className="sb-ocorrencia-fixa__lista">
                    {ocorrencias.map((o) => {
                      const dados = lerOcorrencia(o.resumo);
                      return (
                        <li key={chaveEvento(o)}>
                          <p className="sb-evento__titulo">
                            <Icone nome="alerta" tamanho={20} /> {dados.tipo} às <time dateTime={o.momento}>{horaSP(o.momento)}</time>
                          </p>
                          {dados.descricao && <p>{dados.descricao}</p>}
                        </li>
                      );
                    })}
                  </ul>
                </Cartao>
              )}

              {modo === "resumo" && eventos.length > 0 && (
                <Cartao titulo={`Resumo de ${primeiroNome(crianca.nome)}`}>
                  <ul className="sb-contagem">
                    {contagem.map(([tipo, n]) => (
                      <li key={tipo}><strong>{n}</strong> {n === 1 ? TIPOS[tipo]?.rotulo : TIPOS[tipo]?.plural}</li>
                    ))}
                  </ul>
                </Cartao>
              )}

              {eventos.length === 0 && ocorrencias.length === 0 && (
                <Cartao como="div" className="sb-vazio">
                  <p>{diaAtual === hoje ? "Ainda não há registros hoje. Eles aparecem aqui assim que a equipe anotar." : "Não há registros neste dia."}</p>
                </Cartao>
              )}

              {eventos.length > 0 && (
                <section aria-labelledby="titulo-tempo">
                  <h2 id="titulo-tempo" className="sb-so-leitor">Linha do tempo de {primeiroNome(crianca.nome)}</h2>
                  <ol className="sb-tempo">
                    {ordenados.map((e) => <EventoCartao key={chaveEvento(e)} evento={e} />)}
                  </ol>
                </section>
              )}
              {vivo && <small className="sb-atualizado">Atualizando sozinho. Última checagem às {horaSP(agora())}.</small>}
            </>
          )}
        </>
      )}
    </main>
  );
}
