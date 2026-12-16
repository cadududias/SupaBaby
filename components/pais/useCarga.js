"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { criarCarga, estadoInicial } from "./carga";

/**
 * Carrega dados de uma função async e guarda { dados, erro, carregando, atualizadoEm }.
 * Os dados ficam presos à `chave` que os pediu: se a chave muda, a tela não mostra os dados da chave antiga
 * (nem por um instante) e as respostas velhas são descartadas.
 * `recarregar({ silencioso: true })` atualiza sem voltar ao estado "carregando".
 * `definir` aceita o novo valor ou uma função (dados) => novos dados e invalida leituras em curso.
 * Para criar um item antes da primeira leitura, passe a lista inicial como segundo argumento.
 */
export default function useCarga(carregar, chave) {
  const [estado, setEstado] = useState(() => estadoInicial(chave));
  const funcao = useRef(carregar);
  useEffect(() => {
    funcao.current = carregar;
  });

  const carga = useMemo(() => criarCarga(chave, () => funcao.current(), setEstado), [chave]);
  useEffect(() => {
    carga.iniciar();
    return carga.cancelar;
  }, [carga]);

  const atual = estado.chave === chave;
  return {
    dados: atual ? estado.dados : null,
    erro: atual ? estado.erro : null,
    carregando: atual ? estado.carregando : true,
    atualizadoEm: atual ? estado.atualizadoEm : null,
    recarregar: carga.recarregar,
    definir: carga.definir,
  };
}
