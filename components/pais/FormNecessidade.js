"use client";

import { useId, useState } from "react";
import { agora, alterarRecorrencia, criarRecorrencia, enviarNecessidade } from "@/lib/exemplos/api";
import { erroApi } from "@/lib/exemplos/erro";
import { diaSP } from "@/lib/exemplos/tempo";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Cartao from "@/components/ui/Cartao";
import Categoria, { CATEGORIAS } from "@/components/ui/Categoria";
import MensagemErro from "@/components/ui/MensagemErro";
import CampoArquivo from "./CampoArquivo";
import CamposRepeticao from "./CamposRepeticao";
import ReguaMl from "./ReguaMl";
import { DIAS_UTEIS, instanteDoCampo, proximaHoraCheia } from "./calendario";

const PRIORIDADES = [
  { valor: "baixa", rotulo: "Baixa" },
  { valor: "normal", rotulo: "Normal" },
  { valor: "alta", rotulo: "Alta" },
];
const COM_REGUA = ["alimentacao", "leite_materno"];
const nomeDoArquivo = (path) => (path ? String(path).split("/").pop() : "");

/** "Mamadeira" + 120 ml vira "Mamadeira, 120 ml" (o contrato não tem campo de ml: a quantidade vai na descrição). */
const comQuantidade = (texto, ml) => (ml > 0 ? `${texto.trim().replace(/[\s.,;:]+$/, "")}, ${ml} ml` : texto.trim());

/**
 * Nova necessidade (RF12, RF15, RF16), nova repetição (RF17) ou edição de uma repetição.
 * Sem `serie`: cria. Em "Só uma vez" chama enviarNecessidade; em "Repete" chama criarRecorrencia.
 * Com `serie`: edita (alterarRecorrencia); a categoria não muda.
 * iniciarRepetindo abre já em "Repete". aoSalvar({ tipo: "avulsa" | "recorrencia" | "edicao", resultado }).
 */
export default function FormNecessidade({ crianca, serie, iniciarRepetindo = false, aoSalvar, aoCancelar }) {
  const editando = Boolean(serie);
  const idErro = useId();
  const idAjudaReceita = useId();

  const [categoria, setCategoria] = useState(serie?.categoria ?? null);
  const [prioridade, setPrioridade] = useState(serie?.prioridade ?? "normal");
  const [previsto, setPrevisto] = useState(() => proximaHoraCheia());
  const [descricao, setDescricao] = useState(serie?.descricao ?? "");
  const [ml, setMl] = useState(0);
  const [medicamento, setMedicamento] = useState(serie?.medicamento ?? "");
  const [dose, setDose] = useState(serie?.dose ?? "");
  const [receita, setReceita] = useState(serie?.receita_path ? { path: serie.receita_path, nome: nomeDoArquivo(serie.receita_path) } : null);
  const [subindo, setSubindo] = useState(false);
  const [repete, setRepete] = useState(editando || iniciarRepetindo);
  const [calendario, setCalendario] = useState({
    horarios: serie?.horarios ? [...serie.horarios] : ["08:00"],
    dias: serie?.dias_semana ? [...serie.dias_semana] : [...DIAS_UTEIS],
    dataInicio: serie?.data_inicio ?? diaSP(agora()),
    dataFim: serie?.data_fim ?? "",
  });
  const [enviando, setEnviando] = useState(false);
  const [problema, setProblema] = useState(null); // { erro } do contrato ou { mensagem } local

  const semTurma = crianca.turma_id == null;
  const medicacao = categoria === "medicacao";
  const faltaReceita = medicacao && !receita;
  const bloqueado = semTurma || enviando || subindo || faltaReceita;
  const mudarCalendario = (parte) => setCalendario((c) => ({ ...c, ...parte }));

  function escolherCategoria(valor) {
    if (medicacao && valor !== categoria) {
      setReceita(null);
      setSubindo(false);
    }
    setCategoria(valor);
    setProblema(null);
    if (!COM_REGUA.includes(valor)) setMl(0);
  }

  async function enviar(e) {
    e.preventDefault();
    if (enviando || subindo) return;
    setProblema(null);
    if (semTurma) return setProblema({ erro: erroApi("SEM_TURMA") });
    if (!categoria) return setProblema({ mensagem: "Escolha a categoria da necessidade." });
    // Medicação sem receita não sai daqui: o botão já fica bloqueado e este teste cobre o Enter no campo.
    if (faltaReceita) return setProblema({ erro: erroApi("MEDICACAO_INCOMPLETA") });

    if (descricao.trim() === "") return setProblema({ erro: erroApi("DESCRICAO_OBRIGATORIA") });

    const comuns = { prioridade, descricao: editando ? descricao.trim() : comQuantidade(descricao, ml) };
    const remedio = medicacao ? { medicamento: medicamento.trim(), dose: dose.trim(), receita_path: receita?.path ?? "" } : {};
    const regra = {
      horarios: [...new Set(calendario.horarios)].sort(),
      dias_semana: calendario.dias,
      data_inicio: calendario.dataInicio,
      data_fim: calendario.dataFim || null,
    };

    setEnviando(true);
    try {
      let saida;
      if (editando) {
        saida = { tipo: "edicao", resultado: await alterarRecorrencia(serie.id, { ...comuns, ...remedio, ...regra }) };
      } else if (repete) {
        saida = { tipo: "recorrencia", resultado: await criarRecorrencia(crianca.id, { categoria, ...comuns, ...remedio, ...regra }) };
      } else {
        saida = {
          tipo: "avulsa",
          resultado: await enviarNecessidade(crianca.id, { categoria, ...comuns, ...remedio, previsto_para: instanteDoCampo(previsto) }),
        };
      }
      aoSalvar(saida);
    } catch (err) {
      setProblema({ erro: err });
    } finally {
      setEnviando(false);
    }
  }

  const titulo = editando ? "Editar repetição" : "Nova necessidade";
  return (
    <Cartao titulo={titulo}>
      <form className="sb-formulario" onSubmit={enviar}>
        {editando ? (
          <p className="sb-formulario__categoria">
            <Categoria categoria={categoria} comRotulo />
            <small>A categoria não muda. Para outra, cancele esta repetição e crie uma nova.</small>
          </p>
        ) : (
          <fieldset className="sb-conjunto">
            <legend>Categoria</legend>
            <div className="sb-grade-categorias">
              {Object.entries(CATEGORIAS).map(([valor, c]) => (
                <BotaoAdesivo key={valor} icone={c.icone} selecionado={categoria === valor} onClick={() => escolherCategoria(valor)}>
                  {c.rotulo}
                </BotaoAdesivo>
              ))}
            </div>
          </fieldset>
        )}

        {categoria && (
          <>
            {!editando && (
              <fieldset className="sb-conjunto">
                <legend>Quando</legend>
                <div className="sb-grupo">
                  <BotaoAdesivo selecionado={!repete} onClick={() => setRepete(false)}>Só uma vez</BotaoAdesivo>
                  <BotaoAdesivo selecionado={repete} icone="repetir" onClick={() => setRepete(true)}>Repete</BotaoAdesivo>
                </div>
              </fieldset>
            )}

            <fieldset className="sb-conjunto">
              <legend>Prioridade</legend>
              <div className="sb-grupo">
                {PRIORIDADES.map((p) => (
                  <BotaoAdesivo key={p.valor} selecionado={prioridade === p.valor} onClick={() => setPrioridade(p.valor)}>{p.rotulo}</BotaoAdesivo>
                ))}
              </div>
            </fieldset>

            {!editando && !repete && (
              <label>
                Horário previsto
                <input type="datetime-local" name="previsto_para" required value={previsto} onChange={(e) => setPrevisto(e.target.value)} />
              </label>
            )}
            {(editando || repete) && <CamposRepeticao {...calendario} aoMudar={mudarCalendario} />}

            {medicacao && (
              <>
                <label>
                  Medicamento
                  <input name="medicamento" required autoComplete="off" value={medicamento} onChange={(e) => setMedicamento(e.target.value)} />
                </label>
                <label>
                  Dose
                  <input name="dose" required autoComplete="off" placeholder="Ex.: 5 ml" value={dose} onChange={(e) => setDose(e.target.value)} />
                </label>
                <CampoArquivo
                  rotulo="Receita (PDF, JPG ou PNG de até 5 MB)" tipo="receita" criancaId={crianca.id} valor={receita}
                  aoMudar={setReceita} aoOcupar={setSubindo} obrigatorio invalido={Boolean(problema) && faltaReceita} idAjuda={idAjudaReceita}
                />
              </>
            )}

            {!editando && COM_REGUA.includes(categoria) && <ReguaMl valor={ml} aoMudar={setMl} />}

            <label>
              {medicacao ? "Como dar o remédio" : "Descrição"}
              <textarea
                name="descricao" required rows={3} value={descricao} onChange={(e) => setDescricao(e.target.value)}
                placeholder={medicacao ? "Ex.: depois do almoço, com um pouco de água" : "Ex.: mamadeira morna, sem bico ortodôntico"}
              />
            </label>

            {faltaReceita && (
              <p id={idAjudaReceita} className="sb-formulario__ajuda">Anexe a receita para liberar o envio. Sem ela, a medicação não é enviada.</p>
            )}
            {problema && <MensagemErro id={idErro} erro={problema.erro} mensagem={problema.mensagem} />}

            <div className="sb-formulario__acoes">
              <BotaoAdesivo type="submit" variante="primario" disabled={bloqueado} aria-describedby={faltaReceita ? idAjudaReceita : undefined}>
                {enviando ? "Enviando…" : editando ? "Salvar repetição" : repete ? "Criar repetição" : "Enviar necessidade"}
              </BotaoAdesivo>
              <BotaoAdesivo onClick={aoCancelar} disabled={enviando}>Cancelar</BotaoAdesivo>
            </div>
          </>
        )}
        {!categoria && (
          <div className="sb-formulario__acoes">
            <BotaoAdesivo onClick={aoCancelar}>Cancelar</BotaoAdesivo>
          </div>
        )}
      </form>
    </Cartao>
  );
}
