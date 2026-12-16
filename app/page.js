"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { buscarMe } from "@/lib/exemplos/api";
import Carregando from "@/components/ui/Carregando";
import { destinoDe } from "@/components/acesso/destino";

// "/" manda cada pessoa para o lugar certo conforme a sessão (RF01).
export default function Inicio() {
  const router = useRouter();
  useEffect(() => {
    buscarMe().then(
      (me) => router.replace(destinoDe(me)),
      () => router.replace("/entrar"),
    );
  }, [router]);
  return (
    <main className="sb-pagina">
      <Carregando rotulo="Abrindo o SupaBaby…" bloco />
    </main>
  );
}
