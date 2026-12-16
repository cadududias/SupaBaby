"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { buscarMe, listarCriancas, listarPedidosCadastro } from "@/lib/exemplos/api";
import { observarSessao, sair } from "@/lib/exemplos/sessao";
import MensagemErro from "@/components/ui/MensagemErro";
import { notificar, useAvisos } from "./avisos";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import BarraInferior from "@/components/ui/BarraInferior";
import BarraLateral from "@/components/ui/BarraLateral";
import Cabecalho from "@/components/ui/Cabecalho";
import Carregando from "@/components/ui/Carregando";
import { ITENS_PAIS, ITENS_CUIDADOR, ITENS_COORDENACAO } from "@/components/ui/menus";
import { destinoDe, AREAS } from "./destino";
import { atualizarContadores, EVENTO_CONTADORES } from "./contadores";

const CONFIG = {
  pais: { itens: ITENS_PAIS },
  cuidador: { itens: ITENS_CUIDADOR },
  coordenador: { itens: ITENS_COORDENACAO, lateral: true },
};

/**
 * Casca das três áreas: confere a sessão, manda quem está no lugar errado para a área certa
 * e mostra a barra (inferior ou lateral) com o botão "Sair". Vale para T17 a T20.
 */
export default function AreaProtegida({ papel, children }) {
  const router = useRouter();
  const [perfil, setPerfil] = useState(null);
  const [erroSaida, setErroSaida] = useState(null);
  const pronto = perfil?.papel === papel;
  const { itens: itensBase, lateral } = CONFIG[papel];
  const [contadores, setContadores] = useState({ pedidos: 0, semTurma: 0 });

  useEffect(() => {
    let vivo = true;
    buscarMe().then(
      (me) => {
        if (!vivo) return;
        const destino = destinoDe(me);
        if (destino === AREAS[papel] && me.papel === papel) setPerfil(me);
        else router.replace(destino);
      },
      () => vivo && router.replace("/entrar"),
    );
    return () => {
      vivo = false;
    };
  }, [papel, router]);

  useEffect(() => {
    if (!perfil) return;
    return observarSessao(perfil, () => {
      setPerfil(null);
      router.replace("/");
    }, notificar);
  }, [perfil, router]);

  useAvisos(atualizarContadores, null, pronto && papel === "coordenador");

  // Contadores da barra lateral (só coordenação): recontam ao abrir e quando uma tela avisa que mudou algo.
  useEffect(() => {
    if (!pronto || papel !== "coordenador") return undefined;
    let vivo = true;
    let bilhete = 0;
    async function contar() {
      const meu = ++bilhete;
      try {
        const [pedidos, semTurma] = await Promise.all([
          listarPedidosCadastro({ status: "pendente" }),
          listarCriancas({ sem_turma: true }),
        ]);
        if (vivo && meu === bilhete) setContadores({ pedidos: pedidos.length, semTurma: semTurma.length });
      } catch {
        // Sem contador não atrapalha a tela; o erro aparece na própria tela.
      }
    }
    contar();
    window.addEventListener(EVENTO_CONTADORES, contar);
    return () => {
      vivo = false;
      window.removeEventListener(EVENTO_CONTADORES, contar);
    };
  }, [pronto, papel]);

  const itens = papel === "coordenador"
    ? itensBase.map((i) =>
        i.href.endsWith("/pedidos") ? { ...i, contador: contadores.pedidos }
        : i.href.endsWith("/criancas-sem-turma") ? { ...i, contador: contadores.semTurma, contadorRotulo: "sem turma" }
        : i)
    : itensBase;

  async function sairAgora() {
    try {
      await sair();
      router.replace("/entrar");
    } catch (err) {
      setErroSaida(err);
    }
  }

  if (!pronto) {
    return (
      <main className="sb-pagina">
        <Carregando rotulo="Abrindo…" bloco />
      </main>
    );
  }

  return (
    <div className={lateral ? "sb-com-barra-lateral" : "sb-com-barra-inferior"}>
      <a className="sb-pular" href="#conteudo">Pular para o conteúdo</a>
      {lateral ? (
        <BarraLateral
          itens={itens}
          rodape={<BotaoAdesivo variante="discreto" icone="sair" bloco onClick={sairAgora}>Sair</BotaoAdesivo>}
        />
      ) : (
        <Cabecalho acoes={<BotaoAdesivo variante="discreto" icone="sair" onClick={sairAgora}>Sair</BotaoAdesivo>} />
      )}
      <div id="conteudo" tabIndex={-1}>
        {erroSaida && <MensagemErro erro={erroSaida} />}
        {children}
      </div>
      {!lateral && <BarraInferior itens={itens} />}
    </div>
  );
}
