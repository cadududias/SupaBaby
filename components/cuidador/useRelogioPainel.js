"use client";

import { useCallback, useEffect, useState } from "react";
import { agora } from "@/lib/exemplos/api";
import { useAvisos } from "@/components/acesso/avisos";
import { AGORA_ATUALIZA_MS } from "./painel";

export default function useRelogioPainel(recarregar) {
  const [relogio, setRelogio] = useState(agora);
  const atualizar = useCallback(() => {
    if (document.hidden) return;
    setRelogio(agora());
    recarregar({ silencioso: true, automatica: true });
  }, [recarregar]);

  useAvisos(atualizar);
  useEffect(() => {
    const timer = setInterval(atualizar, AGORA_ATUALIZA_MS);
    return () => clearInterval(timer);
  }, [atualizar]);
  return relogio;
}
