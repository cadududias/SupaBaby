"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { buscarMe } from "@/lib/exemplos/api";
import { sair } from "@/lib/exemplos/sessao";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import BarraInferior from "@/components/ui/BarraInferior";
import BarraLateral from "@/components/ui/BarraLateral";
import Cabecalho from "@/components/ui/Cabecalho";
import Carregando from "@/components/ui/Carregando";
import { ITENS_PAIS, ITENS_CUIDADOR, ITENS_COORDENACAO } from "@/components/ui/menus";
import { destinoDe, AREAS } from "./destino";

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
  const [pronto, setPronto] = useState(false);
  const { itens, lateral } = CONFIG[papel];

  useEffect(() => {
    let vivo = true;
    buscarMe().then(
      (me) => {
        if (!vivo) return;
        const destino = destinoDe(me);
        if (destino === AREAS[papel] && me.papel === papel) setPronto(true);
        else router.replace(destino);
      },
      () => vivo && router.replace("/entrar"),
    );
    return () => {
      vivo = false;
    };
  }, [papel, router]);

  async function sairAgora() {
    await sair();
    router.replace("/entrar");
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
      <div id="conteudo" tabIndex={-1}>{children}</div>
      {!lateral && <BarraInferior itens={itens} />}
    </div>
  );
}
