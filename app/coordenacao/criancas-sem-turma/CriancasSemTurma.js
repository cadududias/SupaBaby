"use client";

import { useAvisos } from "@/components/acesso/avisos";
import { useRef, useState } from "react";
import { agora, enturmarCrianca, listarCriancas, listarTurmas } from "@/lib/exemplos/api";
import { diaSP } from "@/lib/exemplos/tempo";
import { atualizarContadores } from "@/components/acesso/contadores";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Cartao from "@/components/ui/Cartao";
import Carregando from "@/components/ui/Carregando";
import MensagemErro from "@/components/ui/MensagemErro";
import useCarga from "@/components/pais/useCarga";
import { idadeTexto } from "@/components/pais/formatar";
import { plural, rotuloFaixa } from "@/components/coordenacao/rotulos";

const carregar = async () => {
  const [criancas, turmas] = await Promise.all([listarCriancas({ sem_turma: true }), listarTurmas()]);
  return { criancas, turmas };
};

/** RF06: crianças sem turma e enturmação. Enturmar tira a criança desta lista. */
export default function CriancasSemTurma() {
  const { dados, erro, carregando, recarregar, definir } = useCarga(carregar, "sem-turma");
  useAvisos(recarregar);
  const [escolhas, setEscolhas] = useState({});
  const [ocupado, setOcupado] = useState(null);
  const [erroAcao, setErroAcao] = useState({ id: null, erro: null });
  const [resultado, setResultado] = useState("");
  const titulo = useRef(null);
  const hoje = diaSP(agora());

  async function enturmar(crianca) {
    const turmaId = escolhas[crianca.id];
    if (ocupado != null || !turmaId) return;
    setErroAcao({ id: null, erro: null });
    setResultado("");
    setOcupado(crianca.id);
    try {
      await enturmarCrianca(crianca.id, { turma_id: Number(turmaId) });
      const turma = dados.turmas.find((t) => t.id === Number(turmaId));
      definir((d) => ({ ...d, criancas: d.criancas.filter((c) => c.id !== crianca.id) }));
      // Invalida a leitura anterior ao PATCH e inclui cadastros recebidos durante a gravação.
      recarregar({ silencioso: true });
      setResultado(`${crianca.nome} entrou na turma ${turma?.nome ?? ""}.`.replace("  "," "));
      atualizarContadores();
      setTimeout(() => titulo.current?.focus(), 0);
    } catch (err) {
      if (err?.codigo === "NAO_ENCONTRADO") {
        setResultado(`${crianca.nome} já tem turma ou está indisponível. Nenhuma alteração foi feita.`);
        definir((d) => ({ ...d, criancas: d.criancas.filter((c) => c.id !== crianca.id) }));
        await recarregar({ silencioso: true });
        atualizarContadores();
      } else {
        setErroAcao({ id: crianca.id, erro: err });
      }
    } finally {
      setOcupado(null);
    }
  }

  return (
    <main className="sb-pagina sb-pagina--larga" aria-labelledby="titulo-sem-turma">
      <div>
        <h1 id="titulo-sem-turma" ref={titulo} tabIndex={-1}>Crianças sem turma</h1>
        {dados && <p>{dados.criancas.length === 0 ? "Todas as crianças têm turma." : `${plural(dados.criancas.length, "criança esperando", "crianças esperando")} uma turma.`}</p>}
      </div>

      <div role="status" aria-live="polite">{resultado && <p><strong>{resultado}</strong></p>}</div>
      {carregando && <Carregando rotulo="Buscando crianças…" bloco />}
      {erro && <MensagemErro erro={erro} aoTentarDeNovo={() => recarregar()} />}

      {dados && dados.criancas.length === 0 && (
        <Cartao como="div" className="sb-vazio"><p>Nenhuma criança sem turma. Crianças novas aparecem aqui.</p></Cartao>
      )}

      {dados && dados.criancas.length > 0 && dados.turmas.length === 0 && (
        <MensagemErro tipo="aviso" mensagem="Ainda não há turmas. Crie uma turma para poder enturmar.">
          <BotaoAdesivo href="/coordenacao/turmas" icone="turma">Criar turma</BotaoAdesivo>
        </MensagemErro>
      )}

      {dados && dados.criancas.length > 0 && (
        <ul className="sb-lista-coord">
          {dados.criancas.map((c) => {
            const idErro = `erro-enturmar-${c.id}`;
            const meuErro = erroAcao.id === c.id ? erroAcao.erro : null;
            return (
              <Cartao como="li" key={c.id} className="sb-linha-coord">
                <div className="sb-linha-coord__dados">
                  <h2>{c.nome}</h2>
                  <p>{idadeTexto(c.data_nascimento, hoje)}</p>
                </div>
                <div className="sb-linha-coord__acoes sb-linha-coord__acoes--form">
                  <label>
                    <span className="sb-so-leitor">Turma de {c.nome}</span>
                    <select
                      value={escolhas[c.id] ?? ""}
                      onChange={(e) => setEscolhas((x) => ({ ...x, [c.id]: e.target.value }))}
                      aria-describedby={meuErro ? idErro : undefined}
                      disabled={dados.turmas.length === 0 || ocupado === c.id}
                    >
                      <option value="">Escolha a turma</option>
                      {dados.turmas.map((t) => (
                        <option key={t.id} value={t.id}>{t.nome} ({rotuloFaixa(t.faixa_etaria)})</option>
                      ))}
                    </select>
                  </label>
                  <BotaoAdesivo variante="primario" icone="turma" disabled={!escolhas[c.id]} aria-disabled={ocupado != null || undefined} onClick={() => enturmar(c)}>
                    {ocupado === c.id ? "Enturmando…" : "Enturmar"}<span className="sb-so-leitor">: {c.nome}</span>
                  </BotaoAdesivo>
                </div>
                {meuErro && <MensagemErro id={idErro} erro={meuErro} className="sb-linha-coord__erro" />}
              </Cartao>
            );
          })}
        </ul>
      )}
    </main>
  );
}
