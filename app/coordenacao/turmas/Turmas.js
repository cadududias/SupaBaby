"use client";

import { useId, useRef, useState } from "react";
import { criarTurma, listarCriancas, listarCuidadores, listarTurmas } from "@/lib/exemplos/api";
import { atualizarContadores } from "@/components/acesso/contadores";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Cartao from "@/components/ui/Cartao";
import Carregando from "@/components/ui/Carregando";
import MensagemErro from "@/components/ui/MensagemErro";
import useCarga from "@/components/pais/useCarga";
import { FAIXAS, plural, rotuloFaixa } from "@/components/coordenacao/rotulos";

const carregar = async () => {
  const [turmas, criancas, cuidadores] = await Promise.all([listarTurmas(), listarCriancas(), listarCuidadores()]);
  return { turmas, criancas, cuidadores };
};

/** RF06: turmas por faixa etária, com as crianças e os cuidadores de cada uma, e o formulário de nova turma. */
export default function Turmas() {
  const { dados, erro, carregando, recarregar, definir } = useCarga(carregar, "turmas");
  const idErro = useId();
  const campoNome = useRef(null);
  const [nome, setNome] = useState("");
  const [faixa, setFaixa] = useState(FAIXAS[0].valor);
  const [enviando, setEnviando] = useState(false);
  const [erroForm, setErroForm] = useState(null);
  const [resultado, setResultado] = useState("");

  async function criar(e) {
    e.preventDefault();
    if (enviando) return;
    setErroForm(null);
    setResultado("");
    setEnviando(true);
    try {
      const turma = await criarTurma({ nome, faixa_etaria: faixa });
      definir((d) => (d ? { ...d, turmas: [...d.turmas, turma] } : d));
      if (!dados) recarregar({ silencioso: true });
      setResultado(`Turma ${turma.nome} criada.`);
      setNome("");
      atualizarContadores();
      campoNome.current?.focus();
    } catch (err) {
      setErroForm(err);
      campoNome.current?.focus();
    } finally {
      setEnviando(false);
    }
  }

  const nomeRuim = erroForm?.codigo === "NOME_EM_USO" || erroForm?.codigo === "DADOS_INVALIDOS";

  return (
    <main className="sb-pagina sb-pagina--larga" aria-labelledby="titulo-turmas">
      <div>
        <h1 id="titulo-turmas">Turmas</h1>
        {dados && <p>{plural(dados.turmas.length, "turma", "turmas")}.</p>}
      </div>

      {carregando && <Carregando rotulo="Buscando turmas…" bloco />}
      {erro && <MensagemErro erro={erro} aoTentarDeNovo={() => recarregar()} />}

      <Cartao titulo="Nova turma">
        <form className="sb-formulario" onSubmit={criar}>
          <div className="sb-duas-colunas">
            <label>
              Nome da turma
              <input
                ref={campoNome} name="nome" required autoComplete="off" placeholder="Ex.: Berçário I B"
                value={nome} onChange={(e) => setNome(e.target.value)}
                aria-invalid={nomeRuim ? "true" : undefined} aria-describedby={erroForm ? idErro : undefined}
              />
            </label>
            <label>
              Faixa etária
              <select name="faixa_etaria" value={faixa} onChange={(e) => setFaixa(e.target.value)}>
                {FAIXAS.map((f) => <option key={f.valor} value={f.valor}>{f.rotulo}</option>)}
              </select>
            </label>
          </div>
          {erroForm && <MensagemErro id={idErro} erro={erroForm} />}
          <div role="status" aria-live="polite">{resultado && <p><strong>{resultado}</strong></p>}</div>
          <div className="sb-formulario__acoes">
            <BotaoAdesivo type="submit" variante="primario" icone="mais" aria-disabled={enviando || undefined}>{enviando ? "Criando…" : "Criar turma"}</BotaoAdesivo>
          </div>
        </form>
      </Cartao>

      {dados && dados.turmas.length === 0 && (
        <Cartao como="div" className="sb-vazio"><p>Nenhuma turma ainda. Crie a primeira acima.</p></Cartao>
      )}

      {dados && dados.turmas.length > 0 && (
        <ul className="sb-grade-turmas">
          {dados.turmas.map((t) => {
            const criancas = dados.criancas.filter((c) => c.turma_id === t.id);
            const cuidadores = dados.cuidadores.filter((c) => c.turma_ids.includes(t.id));
            return (
              <Cartao como="li" key={t.id} className="sb-turma">
                <div>
                  <h2>{t.nome}</h2>
                  <p>{rotuloFaixa(t.faixa_etaria)}</p>
                </div>
                <div>
                  <h3>{plural(criancas.length, "criança", "crianças")}</h3>
                  <p>{criancas.length ? criancas.map((c) => c.nome).join(", ") : "Nenhuma criança ainda."}</p>
                </div>
                <div>
                  <h3>{plural(cuidadores.length, "cuidador", "cuidadores")}</h3>
                  <p>{cuidadores.length ? cuidadores.map((c) => c.nome).join(", ") : "Sem cuidador. Atribua em Cuidadores."}</p>
                </div>
              </Cartao>
            );
          })}
        </ul>
      )}
    </main>
  );
}
