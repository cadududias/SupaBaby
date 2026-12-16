"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { buscarMe } from "@/lib/exemplos/api";
import { sair } from "@/lib/exemplos/sessao";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Carregando from "@/components/ui/Carregando";
import Icone from "@/components/ui/Icone";
import { destinoDe } from "@/components/acesso/destino";

export default function Aguardando() {
  const router = useRouter();
  const [me, setMe] = useState(null);

  useEffect(() => {
    buscarMe().then(
      (r) => {
        const destino = destinoDe(r);
        if (destino === "/aguardando") setMe(r);
        else router.replace(destino);
      },
      () => router.replace("/entrar"),
    );
  }, [router]);

  async function sairAgora() {
    await sair();
    router.replace("/entrar");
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
        <h1 id="titulo-aguardando">{recusado ? "Cadastro recusado" : "Aguardando aprovação"}</h1>
        <div className={`sb-mensagem sb-mensagem--${recusado ? "erro" : "aviso"}`} role="status">
          <Icone nome={recusado ? "alerta" : "relogio"} tamanho={22} />
          <p>
            {recusado
              ? "Seu cadastro foi recusado. Você pode pedir de novo."
              : "Seu cadastro está aguardando aprovação do coordenador."}
          </p>
        </div>
        {recusado && <BotaoAdesivo href="/pedir-cadastro" variante="primario" grande bloco>Pedir de novo</BotaoAdesivo>}
        <BotaoAdesivo variante="discreto" icone="sair" bloco onClick={sairAgora}>Sair</BotaoAdesivo>
      </section>
    </main>
  );
}
