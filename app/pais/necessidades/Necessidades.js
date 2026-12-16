"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  agora, alterarRecorrencia, listarAusencias, listarCriancas, listarNecessidades, listarRecorrencias,
} from "@/lib/exemplos/api";
import { diaSP, ms, somaDias } from "@/lib/exemplos/regras-exemplo";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Cartao from "@/components/ui/Cartao";
import Carregando from "@/components/ui/Carregando";
import Icone from "@/components/ui/Icone";
import MensagemErro from "@/components/ui/MensagemErro";
import CartaoRecorrencia from "@/components/pais/CartaoRecorrencia";
import FormAusencia from "@/components/pais/FormAusencia";
import FormNecessidade from "@/components/pais/FormNecessidade";
import NecessidadeLinha from "@/components/pais/NecessidadeLinha";
import SeletorCrianca from "@/components/pais/SeletorCrianca";
import useCarga from "@/components/pais/useCarga";
import { diaHoraTexto, instanteCompleto } from "@/components/pais/calendario";
import { diaPorExtenso, primeiroNome } from "@/components/pais/formatar";

const ABAS = [
  { id: "dia", rotulo: "Do dia" },
  { id: "repeticoes", rotulo: "Repetições" },
  { id: "ausencias", rotulo: "Ausências" },
];
const ORDEM_STATUS = { ativa: 0, pausada: 1, cancelada: 2 };
const MOTIVO_SEM_TURMA = "A criança ainda não tem turma. Aguarde o coordenador.";

const textoSuspensasDepois = (n) =>
  n == null ? "" : n === 0 ? " Nenhuma necessidade pendente caiu neste período." : n === 1 ? " 1 necessidade ficou suspensa." : ` ${n} necessidades ficaram suspensas.`;

export default function Necessidades() {
  const params = useSearchParams();
  const pedida = Number(params.get("crianca")) || null;
  const [escolhida, setEscolhida] = useState(pedida);
  const [aba, setAba] = useState("dia");
  const [dia, setDia] = useState(null); // null = hoje
  const [formulario, setFormulario] = useState(null); // null | { tipo: "nova", repetindo } | { tipo: "editar", serie } | { tipo: "ausencia" }
  const [aviso, setAviso] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const hoje = diaSP(agora());
  const diaAtual = dia ?? hoje;
  const areaAviso = useRef(null);
  const areaFormulario = useRef(null);
  const botaoNova = useRef(null);
  const botaoAusencia = useRef(null);

  const criancas = useCarga(() => listarCriancas(), "criancas");
  const lista = criancas.dados;
  const crianca = lista?.find((c) => c.id === escolhida) ?? lista?.[0] ?? null;
  const id = crianca?.id;
  const semTurma = crianca != null && crianca.turma_id == null;

  const necessidades = useCarga(() => (id ? listarNecessidades(id, diaAtual) : Promise.resolve(null)), `n|${id}|${diaAtual}`);
  const recorrencias = useCarga(() => (id ? listarRecorrencias(id) : Promise.resolve(null)), `r|${id}`);
  const ausencias = useCarga(() => (id ? listarAusencias(id) : Promise.resolve(null)), `a|${id}`);

  useEffect(() => {
    if (aviso) areaAviso.current?.focus();
  }, [aviso]);

  function escolherCrianca(novo) {
    setEscolhida(novo);
    setFormulario(null);
    setAviso(null);
  }

  function abrirFormulario(novo) {
    setFormulario(novo);
    setAviso(null);
    setTimeout(() => areaFormulario.current?.querySelector("input, button, textarea")?.focus(), 0);
  }

  function fecharFormulario(botao) {
    setFormulario(null);
    setTimeout(() => botao?.current?.focus(), 0);
  }

  function aoSalvarNecessidade({ tipo, resultado }) {
    setFormulario(null);
    if (tipo === "avulsa") {
      setDia(diaSP(resultado.previsto_para) === hoje ? null : diaSP(resultado.previsto_para));
      setAba("dia");
      necessidades.recarregar({ silencioso: true });
      setAviso({ mensagem: `Necessidade enviada para ${diaHoraTexto(resultado.previsto_para)}. A equipe já pode vê-la.` });
    } else if (tipo === "recorrencia") {
      setAba("repeticoes");
      recorrencias.recarregar({ silencioso: true });
      necessidades.recarregar({ silencioso: true });
      setAviso({ mensagem: "Repetição criada. Ela gera as necessidades dos próximos dias." });
    } else {
      setAba("repeticoes");
      recorrencias.definir((atual) => (atual ?? []).map((s) => (s.id === resultado.id ? resultado : s)));
      necessidades.recarregar({ silencioso: true });
      setAviso({ mensagem: "Repetição atualizada. As necessidades futuras foram refeitas com a regra nova." });
    }
  }

  function aoSalvarAusencia({ ausencia, suspensas }) {
    setFormulario(null);
    setAba("ausencias");
    ausencias.recarregar({ silencioso: true });
    necessidades.recarregar({ silencioso: true });
    setAviso({ mensagem: `Ausência avisada de ${instanteCompleto(ausencia.inicio)} até ${instanteCompleto(ausencia.fim)}.${textoSuspensasDepois(suspensas)}` });
  }

  async function mudarStatus(serie, status) {
    setOcupado(true);
    try {
      const nova = await alterarRecorrencia(serie.id, { status });
      recorrencias.definir((atual) => (atual ?? []).map((s) => (s.id === nova.id ? nova : s)));
      necessidades.recarregar({ silencioso: true });
      setAviso({
        mensagem:
          status === "pausada" ? "Repetição pausada. Nenhuma necessidade nova é criada até você retomar."
          : status === "ativa" ? "Repetição retomada. As próximas necessidades foram criadas."
          : "Repetição cancelada. As necessidades futuras dela foram removidas e o histórico ficou.",
      });
    } finally {
      setOcupado(false);
    }
  }

  const naMinhaAusencia = (n) => ausencias.dados?.find((a) => ms(a.inicio) <= ms(n.previsto_para) && ms(n.previsto_para) < ms(a.fim));
  const series = [...(recorrencias.dados ?? [])].sort((a, b) => ORDEM_STATUS[a.status] - ORDEM_STATUS[b.status] || b.id - a.id);
  const ausenciasOrdenadas = [...(ausencias.dados ?? [])].sort((a, b) => ms(b.inicio) - ms(a.inicio));

  return (
    <main className="sb-pagina" aria-labelledby="titulo-necessidades">
      <div>
        <h1 id="titulo-necessidades">Necessidades</h1>
        <p>O que a equipe precisa fazer com a sua criança, o que se repete e quando ela vai faltar.</p>
      </div>

      {criancas.carregando && <Carregando rotulo="Buscando suas crianças…" bloco />}
      {criancas.erro && <MensagemErro erro={criancas.erro} aoTentarDeNovo={() => criancas.recarregar()} />}

      {lista && lista.length === 0 && (
        <Cartao titulo="Nenhuma criança por aqui">
          <p>Cadastre seu filho ou sua filha para enviar necessidades.</p>
          <BotaoAdesivo href="/pais/criancas" variante="primario" icone="mais">Cadastrar criança</BotaoAdesivo>
        </Cartao>
      )}

      {lista && lista.length > 0 && crianca && (
        <>
          <SeletorCrianca criancas={lista} selecionada={crianca.id} aoEscolher={escolherCrianca} />

          {semTurma && <MensagemErro tipo="aviso" mensagem={MOTIVO_SEM_TURMA} />}

          <div className="sb-controles">
            <div className="sb-grupo">
              <BotaoAdesivo
                ref={botaoNova} variante="primario" icone="mais" disabled={semTurma || formulario != null}
                onClick={() => abrirFormulario({ tipo: "nova", repetindo: false })}
              >
                Nova necessidade<span className="sb-so-leitor"> para {primeiroNome(crianca.nome)}</span>
              </BotaoAdesivo>
              <BotaoAdesivo ref={botaoAusencia} icone="ausencia" disabled={formulario != null} onClick={() => abrirFormulario({ tipo: "ausencia" })}>
                Avisar ausência<span className="sb-so-leitor"> de {primeiroNome(crianca.nome)}</span>
              </BotaoAdesivo>
            </div>
          </div>

          <div ref={areaAviso} tabIndex={-1} className="sb-aviso-foco">
            {aviso && <MensagemErro tipo="aviso" mensagem={aviso.mensagem} />}
          </div>

          {formulario && (
            <div ref={areaFormulario}>
              {formulario.tipo === "ausencia" ? (
                <FormAusencia key={crianca.id} crianca={crianca} aoSalvar={aoSalvarAusencia} aoCancelar={() => fecharFormulario(botaoAusencia)} />
              ) : (
                <FormNecessidade
                  key={`${crianca.id}-${formulario.serie?.id ?? "nova"}`} crianca={crianca} serie={formulario.serie}
                  iniciarRepetindo={formulario.repetindo} aoSalvar={aoSalvarNecessidade}
                  aoCancelar={() => fecharFormulario(formulario.serie ? null : botaoNova)}
                />
              )}
            </div>
          )}

          <div className="sb-grupo sb-abas" role="group" aria-label={`Necessidades de ${primeiroNome(crianca.nome)}`}>
            {ABAS.map((a) => (
              <BotaoAdesivo key={a.id} selecionado={aba === a.id} onClick={() => setAba(a.id)}>{a.rotulo}</BotaoAdesivo>
            ))}
          </div>

          {aba === "dia" && (
            <section aria-labelledby="titulo-dia" className="sb-secao">
              <div className="sb-controles">
                <h2 id="titulo-dia">{diaAtual === hoje ? "Hoje" : "Necessidades do dia"}</h2>
                <div className="sb-grupo" role="group" aria-label="Escolher o dia">
                  <BotaoAdesivo variante="discreto" icone="esquerda" aria-label="Dia anterior" onClick={() => setDia(somaDias(diaAtual, -1))}>
                    <span className="sb-so-leitor">Dia anterior</span>
                  </BotaoAdesivo>
                  <BotaoAdesivo variante="discreto" icone="direita" aria-label="Próximo dia" onClick={() => setDia(somaDias(diaAtual, 1))}>
                    <span className="sb-so-leitor">Próximo dia</span>
                  </BotaoAdesivo>
                  {diaAtual !== hoje && <BotaoAdesivo variante="discreto" onClick={() => setDia(null)}>Voltar para hoje</BotaoAdesivo>}
                </div>
              </div>
              <p aria-live="polite">{diaPorExtenso(diaAtual)}</p>
              {necessidades.carregando && <Carregando rotulo="Carregando as necessidades…" bloco />}
              {necessidades.erro && <MensagemErro erro={necessidades.erro} aoTentarDeNovo={() => necessidades.recarregar()} />}
              {necessidades.dados && necessidades.dados.length === 0 && (
                <Cartao como="div" className="sb-vazio">
                  <p>{semTurma ? "Sem turma, ainda não há necessidades para mostrar." : "Nenhuma necessidade neste dia."}</p>
                </Cartao>
              )}
              {necessidades.dados && necessidades.dados.length > 0 && (
                <ul className="sb-tempo">
                  {necessidades.dados.map((n) => <NecessidadeLinha key={n.id} necessidade={n} ausencia={naMinhaAusencia(n)} />)}
                </ul>
              )}
            </section>
          )}

          {aba === "repeticoes" && (
            <section aria-labelledby="titulo-repeticoes" className="sb-secao">
              <div className="sb-controles">
                <h2 id="titulo-repeticoes">Repetições</h2>
                <BotaoAdesivo icone="repetir" disabled={semTurma || formulario != null} onClick={() => abrirFormulario({ tipo: "nova", repetindo: true })}>
                  Nova repetição<span className="sb-so-leitor"> para {primeiroNome(crianca.nome)}</span>
                </BotaoAdesivo>
              </div>
              {recorrencias.carregando && <Carregando rotulo="Carregando as repetições…" bloco />}
              {recorrencias.erro && <MensagemErro erro={recorrencias.erro} aoTentarDeNovo={() => recorrencias.recarregar()} />}
              {recorrencias.dados && series.length === 0 && (
                <Cartao como="div" className="sb-vazio">
                  <p>Nenhuma repetição. Use uma para o que acontece todo dia, como a mamadeira das 10h.</p>
                </Cartao>
              )}
              {series.length > 0 && (
                <ul className="sb-tempo">
                  {series.map((s) => (
                    <CartaoRecorrencia
                      key={s.id} serie={s} ocupado={ocupado || formulario != null} aoMudarStatus={mudarStatus}
                      aoEditar={(serie) => abrirFormulario({ tipo: "editar", serie })}
                    />
                  ))}
                </ul>
              )}
            </section>
          )}

          {aba === "ausencias" && (
            <section aria-labelledby="titulo-ausencias" className="sb-secao">
              <h2 id="titulo-ausencias">Ausências avisadas</h2>
              {ausencias.carregando && <Carregando rotulo="Carregando as ausências…" bloco />}
              {ausencias.erro && <MensagemErro erro={ausencias.erro} aoTentarDeNovo={() => ausencias.recarregar()} />}
              {ausencias.dados && ausenciasOrdenadas.length === 0 && (
                <Cartao como="div" className="sb-vazio">
                  <p>Nenhuma ausência avisada. Se {primeiroNome(crianca.nome)} for faltar, use “Avisar ausência”.</p>
                </Cartao>
              )}
              {ausenciasOrdenadas.length > 0 && (
                <ul className="sb-tempo">
                  {ausenciasOrdenadas.map((a) => (
                    <Cartao como="li" key={a.id} className="sb-evento">
                      <span className="sb-categoria sb-categoria--outros"><Icone nome="ausencia" tamanho={22} /></span>
                      <div className="sb-evento__corpo">
                        <p className="sb-evento__titulo">{a.motivo}</p>
                        <p>
                          <time dateTime={a.inicio}>{instanteCompleto(a.inicio)}</time> até <time dateTime={a.fim}>{instanteCompleto(a.fim)}</time>
                        </p>
                        <p className="sb-evento__meta">{a.atestado_path ? "Com atestado" : "Sem atestado"}</p>
                      </div>
                    </Cartao>
                  ))}
                </ul>
              )}
            </section>
          )}
        </>
      )}
    </main>
  );
}
