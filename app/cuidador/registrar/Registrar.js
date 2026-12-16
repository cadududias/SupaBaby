"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { listarCriancas } from "@/lib/exemplos/api";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Cartao from "@/components/ui/Cartao";
import Carregando from "@/components/ui/Carregando";
import MensagemErro from "@/components/ui/MensagemErro";
import SeletorCrianca from "@/components/pais/SeletorCrianca";
import { criancaSelecionada } from "@/components/pais/selecao";
import useCarga from "@/components/pais/useCarga";
import { FormAlimentacao, FormFralda, FormHumor, FormOcorrencia, FormSono } from "@/components/cuidador/Formularios";

const TIPOS = [
  { valor: "alimentacao", rotulo: "Alimentação", icone: "alimentacao", Form: FormAlimentacao },
  { valor: "sono", rotulo: "Sono", icone: "sono", Form: FormSono },
  { valor: "fralda", rotulo: "Fralda", icone: "fralda", Form: FormFralda },
  { valor: "humor", rotulo: "Humor", icone: "humor", Form: FormHumor },
  { valor: "ocorrencia", rotulo: "Ocorrência", icone: "alerta", Form: FormOcorrencia },
];

export default function Registrar() {
  const pedida = useSearchParams().get("crianca");
  return <Registro key={pedida} pedida={pedida} />;
}

function Registro({ pedida }) {
  const [escolhida, setEscolhida] = useState(pedida);
  const [tipo, setTipo] = useState("alimentacao");
  const [ocupado, setOcupado] = useState(false);
  const criancas = useCarga(() => listarCriancas(), "criancas-registrar");
  const lista = criancas.dados;
  const crianca = criancaSelecionada(lista, escolhida);
  const atual = TIPOS.find((t) => t.valor === tipo);

  return (
    <main className="sb-pagina" aria-labelledby="titulo-registrar">
      <h1 id="titulo-registrar">Registrar</h1>

      {criancas.carregando && <Carregando rotulo="Buscando a turma…" bloco />}
      {criancas.erro && <MensagemErro erro={criancas.erro} aoTentarDeNovo={() => criancas.recarregar()} />}

      {lista && lista.length === 0 && (
        <Cartao como="div" className="sb-vazio">
          <p><strong>Você ainda não tem turma.</strong></p>
          <p>Quando a coordenação atribuir uma turma a você, dá para registrar a rotina das crianças aqui.</p>
        </Cartao>
      )}

      {lista?.length > 0 && !crianca && (
        <SeletorCrianca criancas={lista} selecionada={null} aoEscolher={setEscolhida} />
      )}
      {crianca && (
        <>
          {/* Enquanto um registro viaja, trocar de criança ou de tipo desmontaria o formulário e esconderia a confirmação. */}
          <fieldset className="sb-conjunto sb-sem-moldura" disabled={ocupado}>
            <legend className="sb-so-leitor">Criança e tipo de registro</legend>
            <SeletorCrianca criancas={lista} selecionada={crianca.id} aoEscolher={setEscolhida} />
            <div className="sb-grupo sb-abas" role="group" aria-label="O que registrar">
              {TIPOS.map((t) => (
                <BotaoAdesivo key={t.valor} icone={t.icone} selecionado={t.valor === tipo} onClick={() => setTipo(t.valor)}>{t.rotulo}</BotaoAdesivo>
              ))}
            </div>
          </fieldset>
          <Cartao titulo={`${atual.rotulo} de ${crianca.nome}`} className={tipo === "ocorrencia" ? "sb-cartao--alerta" : undefined}>
            <atual.Form key={`${crianca.id}-${tipo}`} crianca={crianca} aoOcupar={setOcupado} />
          </Cartao>
        </>
      )}
    </main>
  );
}
