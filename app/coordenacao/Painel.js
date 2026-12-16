"use client";

import { useContext } from "react";
import { ContextoPainel } from "@/components/acesso/contadores";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Cartao from "@/components/ui/Cartao";
import Carregando from "@/components/ui/Carregando";
import Icone from "@/components/ui/Icone";
import MensagemErro from "@/components/ui/MensagemErro";
import { plural } from "@/components/coordenacao/rotulos";

/** Painel da coordenação: o que precisa de atenção hoje. */
export default function Painel() {
  const { dados, erro, carregando, recarregar } = useContext(ContextoPainel);

  const widgets = dados && [
    { chave: "pedidos", icone: "pedidos", numero: dados.pedidos, rotulo: plural(dados.pedidos, "pedido de cadastro", "pedidos de cadastro"), href: "/coordenacao/pedidos", acao: "Ver pedidos" },
    { chave: "semTurma", icone: "crianca", numero: dados.semTurma, rotulo: plural(dados.semTurma, "criança sem turma", "crianças sem turma"), href: "/coordenacao/criancas-sem-turma", acao: "Enturmar" },
    { chave: "atrasadas", icone: "alerta", numero: dados.atrasadas, rotulo: plural(dados.atrasadas, "necessidade atrasada hoje", "necessidades atrasadas hoje") },
    { chave: "ocorrencias", icone: "sino", numero: dados.ocorrencias, rotulo: plural(dados.ocorrencias, "ocorrência hoje", "ocorrências hoje") },
  ];

  return (
    <main className="sb-pagina sb-pagina--larga" aria-labelledby="titulo-painel">
      <div>
        <h1 id="titulo-painel">Painel</h1>
        <p>O que precisa da sua atenção hoje.</p>
      </div>

      {carregando && <Carregando rotulo="Montando o painel…" bloco />}
      {erro && <MensagemErro erro={erro} aoTentarDeNovo={() => recarregar()} />}

      {widgets && (
        <ul className="sb-grade-widgets">
          {widgets.map((w) => (
            <Cartao como="li" key={w.chave} className="sb-widget" destaque={w.chave === "atrasadas" && w.numero > 0 ? "atrasada" : undefined}>
              <Icone nome={w.icone} tamanho={26} />
              <p className="sb-widget__numero" aria-hidden="true">{w.numero}</p>
              <p className="sb-widget__rotulo">{w.rotulo}</p>
              {w.href && <BotaoAdesivo href={w.href}>{w.acao}</BotaoAdesivo>}
            </Cartao>
          ))}
        </ul>
      )}

      <Cartao titulo="Atalhos">
        <div className="sb-formulario__acoes">
          <BotaoAdesivo href="/coordenacao/turmas" icone="turma">Nova turma</BotaoAdesivo>
          <BotaoAdesivo href="/coordenacao/cuidadores" icone="grupo">Novo cuidador</BotaoAdesivo>
        </div>
      </Cartao>
    </main>
  );
}
