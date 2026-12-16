"use client";

import { useState } from "react";
import BarraInferior from "@/components/ui/BarraInferior";
import BarraLateral from "@/components/ui/BarraLateral";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Cabecalho from "@/components/ui/Cabecalho";
import Cartao from "@/components/ui/Cartao";
import Carregando from "@/components/ui/Carregando";
import Categoria, { CATEGORIAS } from "@/components/ui/Categoria";
import ConfirmarDeslizando from "@/components/ui/ConfirmarDeslizando";
import Icone, { NOMES_ICONES } from "@/components/ui/Icone";
import MensagemErro from "@/components/ui/MensagemErro";
import { ITENS_COORDENACAO, ITENS_CUIDADOR, ITENS_PAIS } from "@/components/ui/menus";
import Pilula, { SITUACOES } from "@/components/ui/Pilula";
import { erroApi } from "@/lib/exemplos/erro";

const BARRAS = {
  pais: { rotulo: "Pais (barra inferior)", itens: ITENS_PAIS },
  cuidador: { rotulo: "Cuidador (barra inferior)", itens: ITENS_CUIDADOR },
  coordenacao: {
    rotulo: "Coordenação (barra lateral)",
    itens: ITENS_COORDENACAO.map((i) => ({ ...i, contador: { "/coordenacao/pedidos": 2, "/coordenacao/criancas-sem-turma": 1 }[i.href] })),
  },
};

const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

export default function Demonstracao() {
  const [barra, setBarra] = useState("pais");
  const [ativos, setAtivos] = useState({ pais: "/pais/hoje", cuidador: "/cuidador/turma", coordenacao: "/coordenacao" });
  const [categoria, setCategoria] = useState("alimentacao");
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const atual = BARRAS[barra];
  const lateral = barra === "coordenacao";
  const navegar = (item, e) => {
    e.preventDefault(); // nesta página provisória as rotas das telas ainda não existem
    setAtivos((a) => ({ ...a, [barra]: item.href }));
  };

  async function enviarComErro() {
    setErro(null);
    setEnviando(true);
    await espera(600);
    setErro(erroApi("MEDICACAO_INCOMPLETA"));
    setEnviando(false);
  }

  return (
    <div className={lateral ? "sb-com-barra-lateral" : "sb-com-barra-inferior"}>
      <a className="sb-pular" href="#conteudo">Pular para o conteúdo</a>
      {!lateral && <Cabecalho acoes={<BotaoAdesivo variante="discreto" icone="sair">Sair</BotaoAdesivo>} />}
      {lateral && (
        <BarraLateral
          itens={atual.itens}
          ativo={ativos.coordenacao}
          aoNavegar={navegar}
          rodape={<BotaoAdesivo variante="discreto" icone="sair" bloco>Sair</BotaoAdesivo>}
        />
      )}
      <main id="conteudo" className="sb-pagina sb-pagina--larga">
        <header className="sb-entra">
          <h1>Componentes base</h1>
          <p>Página provisória do T15 para conferir o tema SupaBaby. Ela sai no T20.</p>
        </header>

        <section className="sb-demo-secao sb-entra" style={{ "--i": 1 }} aria-labelledby="t-pilulas">
          <h2 id="t-pilulas">Pílulas de situação</h2>
          <p>As 4 situações da necessidade (RF14) mais o alerta de atraso (RF20). Sempre com ícone e rótulo.</p>
          <ul className="sb-demo-linha" aria-label="Situações">
            {Object.keys(SITUACOES).map((s) => (
              <li key={s}><Pilula situacao={s} /></li>
            ))}
          </ul>
          <ul className="sb-demo-linha" aria-label="Situações em tamanho grande">
            {Object.keys(SITUACOES).map((s) => (
              <li key={s}><Pilula situacao={s} grande /></li>
            ))}
          </ul>
        </section>

        <section className="sb-demo-secao sb-entra" style={{ "--i": 2 }} aria-labelledby="t-categorias">
          <h2 id="t-categorias">Categorias (RF15)</h2>
          <ul className="sb-demo-linha">
            {Object.keys(CATEGORIAS).map((c) => (
              <li key={c}><Categoria categoria={c} comRotulo /></li>
            ))}
          </ul>
          <div role="group" aria-label="Escolha a categoria" className="sb-demo-linha">
            {Object.entries(CATEGORIAS).map(([chave, c]) => (
              <BotaoAdesivo key={chave} icone={c.icone} selecionado={categoria === chave} onClick={() => setCategoria(chave)}>
                {c.rotulo}
              </BotaoAdesivo>
            ))}
          </div>
        </section>

        <section className="sb-demo-secao sb-entra" style={{ "--i": 3 }} aria-labelledby="t-botoes">
          <h2 id="t-botoes">Botão adesivo</h2>
          <div className="sb-demo-linha">
            <BotaoAdesivo variante="primario">Salvar</BotaoAdesivo>
            <BotaoAdesivo>Cancelar</BotaoAdesivo>
            <BotaoAdesivo variante="destaque" icone="mais">Nova necessidade</BotaoAdesivo>
            <BotaoAdesivo variante="perigo" icone="fechar">Não executada</BotaoAdesivo>
            <BotaoAdesivo variante="discreto" icone="editar">Editar</BotaoAdesivo>
            <BotaoAdesivo variante="primario" disabled>Desabilitado</BotaoAdesivo>
            <BotaoAdesivo variante="primario" grande icone="visto">Grande</BotaoAdesivo>
          </div>
        </section>

        <section className="sb-demo-secao sb-entra" style={{ "--i": 4 }} aria-labelledby="t-cartoes">
          <h2 id="t-cartoes">Cartão</h2>
          <div className="sb-demo-grade sb-demo-grade--2">
            <Cartao titulo="Mamadeira" acoes={<Pilula situacao="pendente" />}>
              <p>Alice Lima · 10:00 · Mamadeira de fórmula, 180 ml</p>
            </Cartao>
            <Cartao titulo="Antibiótico" destaque="atrasada" acoes={<Pilula situacao="atrasada" />}>
              <p><Categoria categoria="medicacao" comRotulo /></p>
              <p>Theo Oliveira · 08:00 · Atrasada, borda laranja pulsando</p>
            </Cartao>
            <Cartao titulo="Ocorrência" destaque="alerta" acoes={<Pilula situacao="nao_executada" />}>
              <p>Mordida leve às 10:40. Família avisada.</p>
            </Cartao>
            <Cartao titulo="Pomada" acoes={<Pilula situacao="suspensa" />}>
              <p>Suspensa porque a criança está ausente.</p>
            </Cartao>
          </div>
        </section>

        <section className="sb-demo-secao sb-entra" style={{ "--i": 5 }} aria-labelledby="t-estados">
          <h2 id="t-estados">Carregando e erro</h2>
          <Carregando />
          <div className="sb-demo-linha">
            <BotaoAdesivo variante="primario" onClick={enviarComErro} disabled={enviando}>
              {enviando ? "Enviando…" : "Enviar medicação sem receita"}
            </BotaoAdesivo>
          </div>
          {enviando && <Carregando rotulo="Enviando para a API de exemplo…" />}
          <MensagemErro erro={erro} />
          <MensagemErro tipo="aviso" mensagem="Já existe um registro desse medicamento nesses horários. A série não criou outra dose. Confira o registro na agenda." />
        </section>

        <section className="sb-demo-secao sb-entra" style={{ "--i": 6 }} aria-labelledby="t-deslizar">
          <h2 id="t-deslizar">Arrastar para confirmar</h2>
          <p>Arraste o botão até o fim. No teclado: Tab até o botão e Enter, ou setas para avançar. Com leitor de tela, ative o botão.</p>
          <div className="sb-demo-grade sb-demo-grade--2">
            <ConfirmarDeslizando
              rotulo="Arraste para dar a medicação"
              rotuloConfirmado="Atendida"
              aoConfirmar={() => espera(500)}
            />
            <ConfirmarDeslizando
              rotulo="Arraste (este falha)"
              aoConfirmar={async () => {
                await espera(400);
                throw erroApi("JA_REGISTRADA");
              }}
            />
          </div>
        </section>

        <section className="sb-demo-secao sb-entra" style={{ "--i": 7 }} aria-labelledby="t-barras">
          <h2 id="t-barras">Barras de navegação</h2>
          <p>
            A barra inferior (pais e cuidador, 4 itens) fica fixa embaixo. A lateral (coordenação) aparece à esquerda
            em tela larga e vira uma faixa no topo em tela estreita.
          </p>
          <div role="group" aria-label="Escolha a barra" className="sb-demo-linha">
            {Object.entries(BARRAS).map(([chave, b]) => (
              <BotaoAdesivo key={chave} selecionado={barra === chave} onClick={() => setBarra(chave)}>
                {b.rotulo}
              </BotaoAdesivo>
            ))}
          </div>
        </section>

        <section className="sb-demo-secao sb-entra" style={{ "--i": 8 }} aria-labelledby="t-icones">
          <h2 id="t-icones">Ícones</h2>
          <ul className="sb-demo-linha">
            {NOMES_ICONES.map((n) => (
              <li key={n} style={{ display: "grid", justifyItems: "center", gap: 4, width: 96 }}>
                <Icone nome={n} tamanho={28} />
                <small>{n}</small>
              </li>
            ))}
          </ul>
        </section>
      </main>
      {!lateral && <BarraInferior itens={atual.itens} ativo={ativos[barra]} aoNavegar={navegar} />}
    </div>
  );
}
