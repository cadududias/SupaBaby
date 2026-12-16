"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { agora } from "@/lib/exemplos/api";

/**
 * Carrega dados de uma função async e guarda { dados, erro, carregando, atualizadoEm }.
 * Os dados ficam presos à `chave` que os pediu: se a chave muda, a tela não mostra os dados da chave antiga
 * (nem por um instante) e as respostas velhas são descartadas.
 * `recarregar({ silencioso: true })` atualiza sem voltar ao estado "carregando".
 * `definir` aceita o novo valor ou uma função (dados) => novos dados.
 */
export default function useCarga(carregar, chave) {
  const [estado, setEstado] = useState({ chave, dados: null, erro: null, carregando: true, atualizadoEm: null });
  const bilhete = useRef(0);
  const funcao = useRef(carregar);
  const chaveAtual = useRef(chave);
  useEffect(() => {
    funcao.current = carregar;
    chaveAtual.current = chave;
  });

  const recarregar = useCallback(async ({ silencioso = false } = {}) => {
    const meu = ++bilhete.current;
    const minha = chaveAtual.current;
    if (!silencioso) setEstado({ chave: minha, dados: null, erro: null, carregando: true, atualizadoEm: null });
    try {
      const dados = await funcao.current();
      if (meu === bilhete.current) setEstado({ chave: minha, dados, erro: null, carregando: false, atualizadoEm: agora() });
    } catch (erro) {
      if (meu === bilhete.current) setEstado((e) => ({ ...e, chave: minha, dados: silencioso ? e.dados : null, erro, carregando: false }));
    }
  }, []);

  useEffect(() => {
    recarregar();
    return () => {
      bilhete.current++;
    };
  }, [chave, recarregar]);

  const atual = estado.chave === chave;
  const definir = useCallback(
    (novo) => setEstado((e) => ({ ...e, dados: typeof novo === "function" ? novo(e.dados) : novo })),
    [],
  );
  return {
    dados: atual ? estado.dados : null,
    erro: atual ? estado.erro : null,
    carregando: atual ? estado.carregando : true,
    atualizadoEm: atual ? estado.atualizadoEm : null,
    recarregar,
    definir,
  };
}
