"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  agora, encerrarSono, listarSonosAbertos, registrarAlimentacao, registrarFralda, registrarHumorAtividades, registrarOcorrencia,
  registrarSono, buscarMe,
} from "@/lib/exemplos/api";
import { diaSP, horaSP } from "@/lib/exemplos/tempo";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Cartao from "@/components/ui/Cartao";
import Carregando from "@/components/ui/Carregando";
import Icone from "@/components/ui/Icone";
import MensagemErro from "@/components/ui/MensagemErro";
import ReguaMl from "@/components/pais/ReguaMl";
import useCarga from "@/components/pais/useCarga";
import { primeiroNome, quandoTexto } from "@/components/pais/formatar";
import Rostinho, { HUMORES } from "./Rostinho";
import { agoraLocal, doCampo, instanteAgora } from "./tempo";

/**
 * Envio com estado: { enviando, erro, ok } e executar(função, textoDeSucesso). Impede envio duplo.
 * aoOcupar(true/false) avisa a tela, que trava a troca de criança e de tipo enquanto o registro viaja.
 */
function useEnvio(aoOcupar) {
  const [estado, setEstado] = useState({ enviando: false, erro: null, ok: "" });
  const ocupado = useRef(false);
  async function executar(funcao, textoOk) {
    if (ocupado.current) return false;
    ocupado.current = true;
    aoOcupar?.(true);
    setEstado({ enviando: true, erro: null, ok: "" });
    try {
      await funcao();
      setEstado({ enviando: false, erro: null, ok: textoOk });
      return true;
    } catch (erro) {
      setEstado({ enviando: false, erro, ok: "" });
      return false;
    } finally {
      ocupado.current = false;
      aoOcupar?.(false);
    }
  }
  return { ...estado, executar };
}

function Resultado({ envio, erroLocal }) {
  return (
    <>
      {(erroLocal || envio.erro) && <MensagemErro erro={envio.erro} mensagem={erroLocal} />}
      <p className="sb-registro__ok" role="status">
        {envio.ok && (<><Icone nome="visto" tamanho={20} /><span>{envio.ok}</span></>)}
      </p>
    </>
  );
}

function Horario({ rotulo = "Horário", valor, aoMudar }) {
  return (
    <label>
      {rotulo}
      <input type="datetime-local" required value={valor} max={agoraLocal()} onChange={(e) => aoMudar(e.target.value)} />
    </label>
  );
}

function Opcoes({ legenda, opcoes, valor, aoEscolher, obrigatorio }) {
  return (
    <fieldset className="sb-conjunto">
      <legend>{legenda}{obrigatorio && " (obrigatório)"}</legend>
      <div className="sb-grupo sb-abas">
        {opcoes.map((o) => (
          <BotaoAdesivo key={o.valor} selecionado={valor === o.valor} onClick={() => aoEscolher(valor === o.valor ? "" : o.valor)}>
            {o.rotulo}
          </BotaoAdesivo>
        ))}
      </div>
    </fieldset>
  );
}

const QUALIDADES = [{ valor: "boa", rotulo: "Boa" }, { valor: "regular", rotulo: "Regular" }, { valor: "ruim", rotulo: "Ruim" }];

// ---------- RF07: alimentação ----------
export function FormAlimentacao({ crianca, aoOcupar }) {
  const envio = useEnvio(aoOcupar);
  const [horario, setHorario] = useState(agoraLocal);
  const [oferecido, setOferecido] = useState("");
  const [aceitacao, setAceitacao] = useState("");
  const [ml, setMl] = useState(0);
  const [falta, setFalta] = useState(null);

  async function enviar(e) {
    e.preventDefault();
    if (!aceitacao) return setFalta("Escolha quanto a criança aceitou: tudo, metade ou recusou.");
    setFalta(null);
    const ok = await envio.executar(
      () => registrarAlimentacao(crianca.id, { horario: doCampo(horario), oferecido, aceitacao, mamadeira_ml: ml > 0 ? ml : null }),
      `Alimentação de ${primeiroNome(crianca.nome)} registrada.`,
    );
    if (ok) { setOferecido(""); setAceitacao(""); setMl(0); setHorario(agoraLocal()); }
  }

  return (
    <form className="sb-formulario" onSubmit={enviar}>
      <Horario valor={horario} aoMudar={setHorario} />
      <label>
        O que foi oferecido?
        <input required autoComplete="off" value={oferecido} onChange={(e) => setOferecido(e.target.value)} placeholder="Ex.: papinha de legumes" />
      </label>
      <Opcoes
        legenda="Quanto aceitou?" obrigatorio valor={aceitacao} aoEscolher={setAceitacao}
        opcoes={[{ valor: "tudo", rotulo: "Tudo" }, { valor: "metade", rotulo: "Metade" }, { valor: "recusou", rotulo: "Recusou" }]}
      />
      <ReguaMl valor={ml} aoMudar={setMl} />
      <Resultado envio={envio} erroLocal={falta} />
      <BotaoAdesivo type="submit" variante="primario" grande bloco disabled={envio.enviando}>{envio.enviando ? "Salvando…" : "Registrar alimentação"}</BotaoAdesivo>
    </form>
  );
}

// ---------- RF08: sono ----------
function SonoAberto({ sono, meuId, aoEncerrar, desabilitado }) {
  const [qualidade, setQualidade] = useState("");
  const meu = sono.registrado_por === meuId;
  const hoje = diaSP(agora());
  return (
    <Cartao como="li" className="sb-sono-aberto" data-autor={meu || undefined}>
      <p className="sb-agora__descricao">
        <Icone nome="sono" tamanho={20} /> Dormindo desde {quandoTexto(sono.inicio, hoje)}
      </p>
      {meu ? (
        <>
          <Opcoes legenda="Como foi o sono? (opcional)" opcoes={QUALIDADES} valor={qualidade} aoEscolher={setQualidade} />
          <BotaoAdesivo variante="primario" icone="sono" onClick={() => aoEncerrar(sono, qualidade)} disabled={desabilitado}>
            Encerrar sono
          </BotaoAdesivo>
        </>
      ) : (
        <p className="sb-agora__meta">Quem registrou o início é quem encerra o sono.</p>
      )}
    </Cartao>
  );
}

export function FormSono({ crianca, aoOcupar }) {
  const envio = useEnvio(aoOcupar);
  const envioPassado = useEnvio(aoOcupar); // formulário do sono que já terminou: o erro aparece junto dele
  const eu = useCarga(() => buscarMe(), "eu");
  const abertos = useCarga(() => listarSonosAbertos(crianca.id), `sonos-${crianca.id}`);
  const [inicio, setInicio] = useState("");
  const [fim, setFim] = useState("");
  const [qualidade, setQualidade] = useState("");

  const { recarregar } = abertos;
  const podeIniciar = !abertos.carregando && !abertos.erro && abertos.dados?.length === 0;
  const ocupado = envio.enviando || envioPassado.enviando;

  // Outro cuidador pode iniciar ou encerrar o sono sem gerar uma notificação.
  useEffect(() => {
    function atualizar() {
      if (!document.hidden) recarregar({ silencioso: true, automatica: true });
    }
    const timer = setInterval(atualizar, 20000);
    document.addEventListener("visibilitychange", atualizar);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", atualizar);
    };
  }, [recarregar]);

  async function dormiu() {
    if (!podeIniciar || ocupado) return;
    await envio.executar(() => registrarSono(crianca.id, { inicio: instanteAgora() }), `${primeiroNome(crianca.nome)} dormiu. O sono ficou em aberto.`);
    recarregar();
  }
  async function acordou(sono, q) {
    await envio.executar(
      () => encerrarSono(sono.id, { fim: instanteAgora(), qualidade: q || null }),
      `${primeiroNome(crianca.nome)} acordou. Sono encerrado às ${horaSP(agora())}.`,
    );
    // Recarrega também no erro: um 404 quer dizer que o sono já foi encerrado e não pode continuar na lista.
    recarregar();
  }
  async function jaTerminou(e) {
    e.preventDefault();
    if (ocupado) return;
    const ok = await envioPassado.executar(
      () => registrarSono(crianca.id, { inicio: doCampo(inicio), fim: doCampo(fim), qualidade: qualidade || null }),
      "Sono registrado.",
    );
    if (ok) { setInicio(""); setFim(""); setQualidade(""); }
  }

  return (
    <div className="sb-formulario">
      <BotaoAdesivo variante="primario" grande bloco icone="sono" onClick={dormiu} disabled={!podeIniciar || ocupado}>
        Dormiu agora
      </BotaoAdesivo>

      <section aria-labelledby="sonos-abertos" className="sb-secao">
        <h3 id="sonos-abertos">Sono em aberto</h3>
        {(abertos.carregando || eu.carregando) && <Carregando rotulo="Buscando sonos em aberto…" />}
        {abertos.erro && <MensagemErro erro={abertos.erro} aoTentarDeNovo={() => abertos.recarregar()} />}
        {eu.erro && <MensagemErro erro={eu.erro} />}
        {abertos.dados && eu.dados && abertos.dados.length === 0 && <p>Nenhum sono em aberto de {primeiroNome(crianca.nome)}.</p>}
        {abertos.dados && eu.dados && abertos.dados.length > 0 && (
          <ul className="sb-lista-agora">
            {abertos.dados.map((s) => (
              <SonoAberto key={s.id} sono={s} meuId={eu.dados.id} aoEncerrar={acordou} desabilitado={ocupado || abertos.carregando} />
            ))}
          </ul>
        )}
      </section>

      <Resultado envio={envio} />

      <details className="sb-registro__detalhes">
        <summary>Registrar um sono que já terminou</summary>
        <form className="sb-formulario" onSubmit={jaTerminou}>
          <div className="sb-duas-colunas">
            <Horario rotulo="Início" valor={inicio} aoMudar={setInicio} />
            <Horario rotulo="Fim" valor={fim} aoMudar={setFim} />
          </div>
          <Opcoes legenda="Qualidade (opcional)" opcoes={QUALIDADES} valor={qualidade} aoEscolher={setQualidade} />
          <Resultado envio={envioPassado} />
          <BotaoAdesivo type="submit" disabled={envioPassado.enviando || envio.enviando}>Registrar sono</BotaoAdesivo>
        </form>
      </details>
    </div>
  );
}

// ---------- RF09: fralda ----------
export function FormFralda({ crianca, aoOcupar }) {
  const envio = useEnvio(aoOcupar);
  const [horario, setHorario] = useState(agoraLocal);
  const [tipo, setTipo] = useState("");
  const [consistencia, setConsistencia] = useState("");
  const [falta, setFalta] = useState(null);

  async function enviar(e) {
    e.preventDefault();
    if (!tipo) return setFalta("Escolha xixi ou cocô.");
    setFalta(null);
    const ok = await envio.executar(
      () => registrarFralda(crianca.id, { horario: doCampo(horario), tipo, consistencia: consistencia || null }),
      `Troca de fralda de ${primeiroNome(crianca.nome)} registrada.`,
    );
    if (ok) { setTipo(""); setConsistencia(""); setHorario(agoraLocal()); }
  }

  return (
    <form className="sb-formulario" onSubmit={enviar}>
      <Horario valor={horario} aoMudar={setHorario} />
      <Opcoes legenda="Tipo" obrigatorio valor={tipo} aoEscolher={setTipo} opcoes={[{ valor: "xixi", rotulo: "Xixi" }, { valor: "coco", rotulo: "Cocô" }]} />
      <label>
        Consistência (opcional)
        <input autoComplete="off" value={consistencia} onChange={(e) => setConsistencia(e.target.value)} placeholder="Ex.: pastosa, normal" />
      </label>
      <Resultado envio={envio} erroLocal={falta} />
      <BotaoAdesivo type="submit" variante="primario" grande bloco disabled={envio.enviando}>{envio.enviando ? "Salvando…" : "Registrar fralda"}</BotaoAdesivo>
    </form>
  );
}

// ---------- RF10: humor e atividades ----------
export function FormHumor({ crianca, aoOcupar }) {
  const envio = useEnvio(aoOcupar);
  const [horario, setHorario] = useState(agoraLocal);
  const [humor, setHumor] = useState("");
  const [atividades, setAtividades] = useState("");

  async function enviar(e) {
    e.preventDefault();
    // Sem humor nem atividade a API responde HUMOR_OU_ATIVIDADE (422).
    const ok = await envio.executar(
      () => registrarHumorAtividades(crianca.id, { horario: doCampo(horario), humor: humor || null, atividades: atividades || null }),
      `Humor e atividades de ${primeiroNome(crianca.nome)} registrados.`,
    );
    if (ok) { setHumor(""); setAtividades(""); setHorario(agoraLocal()); }
  }

  return (
    <form className="sb-formulario" onSubmit={enviar}>
      <Horario valor={horario} aoMudar={setHorario} />
      <fieldset className="sb-conjunto">
        <legend>Humor</legend>
        <div className="sb-rostinhos">
          {HUMORES.map((h) => (
            <button
              key={h.valor} type="button" className="sb-rostinho" aria-pressed={humor === h.valor}
              onClick={() => setHumor(humor === h.valor ? "" : h.valor)}
            >
              <Rostinho humor={h.valor} />
              <span>{h.rotulo}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <label>
        Atividades
        <textarea value={atividades} onChange={(e) => setAtividades(e.target.value)} placeholder="Ex.: música com chocalhos" />
      </label>
      {!envio.erro && <p className="sb-formulario__ajuda">Informe o humor, uma atividade ou os dois.</p>}
      <Resultado envio={envio} />
      <BotaoAdesivo type="submit" variante="primario" grande bloco disabled={envio.enviando}>{envio.enviando ? "Salvando…" : "Registrar humor"}</BotaoAdesivo>
    </form>
  );
}

// ---------- RF21: ocorrência ----------
const TIPOS_OCORRENCIA = [
  { valor: "queda", rotulo: "Queda" }, { valor: "febre", rotulo: "Febre" }, { valor: "mordida", rotulo: "Mordida" }, { valor: "outro", rotulo: "Outro" },
];

export function FormOcorrencia({ crianca, aoOcupar }) {
  const envio = useEnvio(aoOcupar);
  const idOutro = useId();
  const [horario, setHorario] = useState(agoraLocal);
  const [tipo, setTipo] = useState("");
  const [outro, setOutro] = useState("");
  const [descricao, setDescricao] = useState("");
  const [falta, setFalta] = useState(null);

  async function enviar(e) {
    e.preventDefault();
    const nomeTipo = tipo === "outro" ? outro.trim() : tipo;
    if (!nomeTipo) return setFalta(tipo === "outro" ? "Diga qual foi a ocorrência." : "Escolha o tipo da ocorrência.");
    setFalta(null);
    const ok = await envio.executar(
      () => registrarOcorrencia(crianca.id, { tipo: nomeTipo, descricao: descricao || null, ocorrida_em: doCampo(horario) }),
      `Ocorrência registrada. Os responsáveis por ${primeiroNome(crianca.nome)} foram avisados agora.`,
    );
    if (ok) { setTipo(""); setOutro(""); setDescricao(""); setHorario(agoraLocal()); }
  }

  return (
    <form className="sb-formulario" onSubmit={enviar}>
      <Horario rotulo="Quando aconteceu" valor={horario} aoMudar={setHorario} />
      <Opcoes legenda="Tipo" obrigatorio valor={tipo} aoEscolher={setTipo} opcoes={TIPOS_OCORRENCIA} />
      {tipo === "outro" && (
        <label htmlFor={idOutro}>
          Qual?
          <input id={idOutro} required autoComplete="off" value={outro} onChange={(e) => setOutro(e.target.value)} placeholder="Ex.: engasgo" />
        </label>
      )}
      <label>
        O que aconteceu e o que foi feito? (opcional)
        <textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} />
      </label>
      <p className="sb-formulario__ajuda">Ao registrar, os responsáveis recebem o aviso na hora.</p>
      <Resultado envio={envio} erroLocal={falta} />
      <BotaoAdesivo type="submit" variante="perigo" grande bloco disabled={envio.enviando}>{envio.enviando ? "Registrando…" : "Registrar ocorrência"}</BotaoAdesivo>
    </form>
  );
}
