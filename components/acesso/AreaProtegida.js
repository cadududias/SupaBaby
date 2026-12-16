"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { buscarMe, buscarPainelCoordenacao, resumoNotificacoes } from "@/lib/exemplos/api";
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
import { ContextoPainel, EVENTO_CONTADORES } from "./contadores";
import useCarga from "@/components/pais/useCarga";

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
    <AreaAutenticada key={perfil.id} papel={papel} sairAgora={sairAgora}>
      {erroSaida && <MensagemErro erro={erroSaida} />}
      {children}
    </AreaAutenticada>
  );
}

function AreaAutenticada({ papel, sairAgora, children }) {
  const caminho = usePathname();
  const { itens: itensBase, lateral } = CONFIG[papel];
  const noPainel = caminho === "/coordenacao";
  const carga = useCarga(
    () => lateral ? buscarPainelCoordenacao(!noPainel) : resumoNotificacoes(),
    noPainel ? "painel" : "barra",
  );
  const { dados, recarregar } = carga;
  useAvisos(recarregar);

  useEffect(() => {
    function atualizar() {
      if (!document.hidden) recarregar({ silencioso: true });
    }
    // A passagem do horário e as ocorrências não geram avisos para a coordenação.
    const timer = noPainel ? setInterval(atualizar, 30000) : null;
    document.addEventListener("visibilitychange", atualizar);
    window.addEventListener(EVENTO_CONTADORES, atualizar);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", atualizar);
      window.removeEventListener(EVENTO_CONTADORES, atualizar);
    };
  }, [noPainel, recarregar]);

  const itens = itensBase.map(item => {
    if (item.href.endsWith("/pedidos")) return { ...item, contador: dados?.pedidos };
    if (item.href.endsWith("/criancas-sem-turma")) return { ...item, contador: dados?.semTurma, contadorRotulo: "sem turma" };
    if (item.href.endsWith("/avisos")) return { ...item, contador: dados?.naoLidos };
    return item;
  });
  const avisos = itens.find(item => item.href.endsWith("/avisos"));
  const total = dados?.naoLidos ?? 0;
  const assunto = papel === "pais" ? "ocorrência" : "alerta";

  return (
    <div className={lateral ? "sb-com-barra-lateral" : "sb-com-barra-inferior"}>
      <a className="sb-pular" href="#conteudo">Pular para o conteúdo</a>
      {lateral ? (
        <BarraLateral
          itens={itens}
          rodape={<BotaoAdesivo variante="discreto" icone="sair" bloco onClick={sairAgora}>Sair</BotaoAdesivo>}
        />
      ) : (
        <Cabecalho acoes={<BotaoAdesivo variante="discreto" icone="sair" onClick={sairAgora}>Sair</BotaoAdesivo>}>
          <div className="sb-aviso-global" role="status" aria-atomic="true">
            {total > 0 && caminho !== avisos.href && (
              <BotaoAdesivo href={avisos.href} icone="sino" variante="destaque" bloco>
                {total} {assunto}{total > 1 ? "s" : ""} · Ver avisos
              </BotaoAdesivo>
            )}
          </div>
        </Cabecalho>
      )}
      <div id="conteudo" tabIndex={-1}>
        {lateral ? <ContextoPainel.Provider value={carga}>{children}</ContextoPainel.Provider> : children}
      </div>
      {!lateral && <BarraInferior itens={itens} />}
    </div>
  );
}
