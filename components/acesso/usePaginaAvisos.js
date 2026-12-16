"use client";

import { useState } from "react";
import { listarCriancas, listarNotificacoes } from "@/lib/exemplos/api";
import useCarga from "@/components/pais/useCarga";
import { useAvisos } from "./avisos";

export default function usePaginaAvisos() {
  const [historico, setHistorico] = useState([]);
  const cursor = historico.at(-1);
  const carga = useCarga(async () => {
    const [pagina, criancas] = await Promise.all([
      listarNotificacoes({ pagina: true, ...cursor }), listarCriancas(),
    ]);
    return { ...pagina, nomes: Object.fromEntries(criancas.map(c => [c.id, c.nome])) };
  }, JSON.stringify(cursor ?? null));
  useAvisos(carga.recarregar);

  function mudar(pilha) {
    setHistorico(pilha);
    document.getElementById("titulo-avisos")?.focus();
  }
  const proxima = carga.dados?.proxima;
  return {
    ...carga,
    anteriores: proxima ? () => mudar([...historico, proxima]) : null,
    recentes: cursor ? () => mudar(historico.slice(0, -1)) : null,
  };
}
