"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { perfilAoEntrar, usuarioAtual } from "@/lib/exemplos/sessao";
import Carregando from "@/components/ui/Carregando";
import { destinoDe } from "@/components/acesso/destino";

// "/" manda cada pessoa para o lugar certo conforme a sessão (RF01).
export default function Inicio() {
  const router = useRouter();
  useEffect(() => {
    let ativo = true;
    usuarioAtual().then(usuario => ativo && perfilAoEntrar(usuario)).then(
      (me) => ativo && router.replace(destinoDe(me)),
      () => ativo && router.replace("/entrar"),
    );
    return () => { ativo = false; };
  }, [router]);
  return (
    <main className="sb-pagina">
      <Carregando rotulo="Abrindo o SupaBaby…" bloco />
    </main>
  );
}
