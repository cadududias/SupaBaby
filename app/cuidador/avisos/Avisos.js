"use client";

import usePaginaAvisos from "@/components/acesso/usePaginaAvisos";
import { atualizarContadores } from "@/components/acesso/contadores";
import { useState } from "react";
import { agora, marcarNotificacaoLida } from "@/lib/exemplos/api";
import { diaSP } from "@/lib/exemplos/tempo";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Cartao from "@/components/ui/Cartao";
import Carregando from "@/components/ui/Carregando";
import Icone from "@/components/ui/Icone";
import MensagemErro from "@/components/ui/MensagemErro";
import { quandoTexto } from "@/components/pais/formatar";

// Avisos que o cuidador recebe (RF20): necessidade próxima ou atrasada. Qualquer outro tipo vira "Aviso".
const TITULOS = {
  necessidade_atrasada: "Necessidade em atraso",
  necessidade_proxima: "Necessidade chegando",
  ocorrencia: "Ocorrência",
};

export default function Avisos() {
  const { dados, erro, carregando, recarregar, definir, recentes, anteriores } = usePaginaAvisos();
  const [erroLeitura, setErroLeitura] = useState(null);
  const hoje = diaSP(agora());

  async function marcar(id) {
    setErroLeitura(null);
    try {
      const { lida_em } = await marcarNotificacaoLida(id);
      atualizarContadores();
      setTimeout(() => document.getElementById(`aviso-${id}`)?.focus(), 0);
      definir((d) => ({ ...d, avisos: d.avisos.map((a) => (a.id === id ? { ...a, lida_em } : a)) }));
    } catch (err) {
      setErroLeitura(err);
    }
  }

  const naoLidos = dados?.avisos.filter((a) => !a.lida_em).length ?? 0;

  return (
    <main className="sb-pagina" aria-labelledby="titulo-avisos">
      <div>
        <h1 id="titulo-avisos" tabIndex={-1}>Avisos</h1>
        {dados && <p>{naoLidos === 0 ? "Nenhum aviso não lido nesta página." : naoLidos === 1 ? "1 aviso não lido nesta página." : `${naoLidos} avisos não lidos nesta página.`}</p>}
      </div>

      {carregando && <Carregando rotulo="Buscando avisos…" bloco />}
      {erro && <MensagemErro erro={erro} aoTentarDeNovo={() => recarregar()} />}
      {erroLeitura && <MensagemErro erro={erroLeitura} />}

      {dados && dados.avisos.length === 0 && (
        <Cartao como="div" className="sb-vazio">
          <p>Nenhum aviso por enquanto.</p>
          <p>Os avisos de horário das necessidades aparecem aqui.</p>
        </Cartao>
      )}

      {dados && dados.avisos.length > 0 && (
        <ul className="sb-lista-avisos">
          {dados.avisos.map((a) => {
            const nome = dados.nomes[a.crianca_id];
            const naoLido = !a.lida_em;
            const titulo = TITULOS[a.tipo] ?? "Aviso";
            return (
              <Cartao como="li" key={a.id} destaque={naoLido ? "alerta" : undefined} className="sb-aviso">
                <span className="sb-categoria sb-categoria--ocorrencia"><Icone nome="alerta" tamanho={22} /></span>
                <div className="sb-aviso__corpo">
                  <h2 id={`aviso-${a.id}`} tabIndex={-1}>
                    {titulo}{nome ? ` · ${nome}` : ""}
                    {naoLido && <span className="sb-aviso__novo"> · Novo</span>}
                  </h2>
                  <p>{quandoTexto(a.criada_em, hoje)}</p>
                  <div className="sb-aviso__acoes">
                    {a.tipo.startsWith("necessidade_") && a.necessidade_id != null && (
                      <BotaoAdesivo href={`/cuidador/agora?necessidade=${a.necessidade_id}`} icone="relogio" onClick={() => naoLido && marcar(a.id)}>Ver agora</BotaoAdesivo>
                    )}
                    {naoLido && (
                      <BotaoAdesivo variante="discreto" icone="visto" onClick={() => marcar(a.id)}>
                        Marcar como lido<span className="sb-so-leitor">: {titulo}{nome ? ` · ${nome}` : ""}</span>
                      </BotaoAdesivo>
                    )}
                  </div>
                </div>
              </Cartao>
            );
          })}
        </ul>
      )}
      {(recentes || anteriores) && (
        <nav className="sb-grupo" aria-label="Páginas de avisos">
          {recentes && <BotaoAdesivo onClick={recentes}>Mais recentes</BotaoAdesivo>}
          {anteriores && <BotaoAdesivo onClick={anteriores}>Mais antigos</BotaoAdesivo>}
        </nav>
      )}
    </main>
  );
}
