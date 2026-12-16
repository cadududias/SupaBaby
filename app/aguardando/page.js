"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { buscarMe } from "@/lib/exemplos/api";
import { sair } from "@/lib/exemplos/sessao";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Carregando from "@/components/ui/Carregando";
import Icone from "@/components/ui/Icone";
import MensagemErro from "@/components/ui/MensagemErro";
import { destinoDe } from "@/components/acesso/destino";

export default function Aguardando() {
  const router = useRouter();
  const [me, setMe] = useState(null);
  const [erro, setErro] = useState(null);
  const titulo = useRef(null);

  useEffect(() => {
    let vivo = true;
    buscarMe().then(
      (r) => {
        if (!vivo) return;
        const destino = destinoDe(r);
        if (destino === "/aguardando") setMe(r);
        else router.replace(destino);
      },
      () => vivo && router.replace("/entrar"),
    );
    return () => {
      vivo = false;
    };
  }, [router]);

  // Leitores de tela anunciam o estado: o foco vai para o título assim que o cadastro carrega.
  useEffect(() => {
    if (me) titulo.current?.focus();
  }, [me]);

  async function sairAgora() {
    try {
      await sair();
      router.replace("/entrar");
    } catch (err) {
      setErro(err);
    }
  }

  if (!me) {
    return (
      <main className="sb-acesso">
        <Carregando rotulo="Conferindo seu cadastro…" bloco />
      </main>
    );
  }

  const recusado = me.status_cadastro === "recusado";
  return (
    <main className="sb-acesso">
      <section className="sb-acesso__cartao sb-entra" aria-labelledby="titulo-aguardando">
        <img src="/simbolo.svg" alt="" width="64" height="64" className="sb-acesso__simbolo" />
        <h1 id="titulo-aguardando" ref={titulo} tabIndex={-1}>{recusado ? "Cadastro recusado" : "Aguardando aprovação"}</h1>
        <div className={`sb-mensagem sb-mensagem--${recusado ? "erro" : "aviso"}`} role="status">
          <Icone nome={recusado ? "alerta" : "relogio"} tamanho={22} />
          <p>
            {recusado
              ? "Seu cadastro foi recusado. Você pode pedir de novo."
              : "Seu cadastro está aguardando aprovação do coordenador."}
          </p>
        </div>
        {recusado && <BotaoAdesivo href="/pedir-cadastro" variante="primario" grande bloco>Pedir de novo</BotaoAdesivo>}
        {erro && <MensagemErro erro={erro} />}
        {!recusado && <BotaoAdesivo href="/" bloco>Conferir cadastro</BotaoAdesivo>}
        <BotaoAdesivo variante="discreto" icone="sair" bloco onClick={sairAgora}>Sair</BotaoAdesivo>
      </section>
    </main>
  );
}
