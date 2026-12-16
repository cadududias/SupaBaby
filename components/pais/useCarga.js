"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Carrega dados de uma função async e guarda { dados, erro, carregando }.
 * Ignora respostas velhas (quando `chave` muda no meio do caminho) e some em silêncio ao desmontar.
 * `recarregar({ silencioso: true })` atualiza sem voltar ao estado "carregando".
 */
export default function useCarga(carregar, chave) {
  const [estado, setEstado] = useState({ dados: null, erro: null, carregando: true });
  const bilhete = useRef(0);
  const funcao = useRef(carregar);
  funcao.current = carregar;

  const recarregar = useCallback(async ({ silencioso = false } = {}) => {
    const meu = ++bilhete.current;
    if (!silencioso) setEstado((e) => ({ ...e, erro: null, carregando: true }));
    try {
      const dados = await funcao.current();
      if (meu === bilhete.current) setEstado({ dados, erro: null, carregando: false });
    } catch (erro) {
      if (meu === bilhete.current) setEstado((e) => ({ dados: silencioso ? e.dados : null, erro, carregando: false }));
    }
  }, []);

  useEffect(() => {
    recarregar();
    return () => {
      bilhete.current++;
    };
  }, [chave, recarregar]);

  return { ...estado, recarregar, definir: (dados) => setEstado((e) => ({ ...e, dados })) };
}
