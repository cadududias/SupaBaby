"use client";

import { useEffect } from "react";

const EVENTO = "supababy:aviso";

export function notificar(aviso) {
  window.dispatchEvent(new CustomEvent(EVENTO, { detail: aviso }));
}

// Reconsulta a rota autorizada. Não exibe o conteúdo recebido pelo canal diretamente.
export function useAvisos(recarregar, criancaId = null, ativo = true) {
  useEffect(() => {
    if (!ativo) return;
    let timer;
    // O canal pode ter perdido eventos enquanto a aba estava em segundo plano.
    function aoVoltar() {
      if (document.hidden) return;
      clearTimeout(timer);
      recarregar({ silencioso: true, automatica: true });
    }
    function atualizar({ detail }) {
      if (criancaId != null && detail.crianca_id !== criancaId) return;
      clearTimeout(timer);
      timer = setTimeout(() => recarregar({ silencioso: true, automatica: true }), 200);
    }
    window.addEventListener(EVENTO, atualizar);
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(EVENTO, atualizar);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [recarregar, criancaId, ativo]);
}
