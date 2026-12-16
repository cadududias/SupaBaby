"use client";

import { useRef, useState } from "react";
import { agora, cadastrarCrianca, listarCriancas } from "@/lib/exemplos/api";
import { diaSP } from "@/lib/exemplos/regras-exemplo";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Cartao from "@/components/ui/Cartao";
import Carregando from "@/components/ui/Carregando";
import MensagemErro from "@/components/ui/MensagemErro";
import useCarga from "@/components/pais/useCarga";
import { dataBR, idadeTexto, iniciais } from "@/components/pais/formatar";

export default function Criancas() {
  const hoje = diaSP(agora());
  const { dados: lista, erro, carregando, recarregar, definir } = useCarga(() => listarCriancas(), "criancas");
  const [aberto, setAberto] = useState(false);
  const [nome, setNome] = useState("");
  const [nascimento, setNascimento] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erroForm, setErroForm] = useState(null);
  const [nova, setNova] = useState(null);
  const campoNome = useRef(null);
  const botaoAbrir = useRef(null);

  function abrir() {
    setAberto(true);
    setNova(null);
    setTimeout(() => campoNome.current?.focus(), 0);
  }

  function fechar() {
    setAberto(false);
    setErroForm(null);
    setTimeout(() => botaoAbrir.current?.focus(), 0);
  }

  async function enviar(e) {
    e.preventDefault();
    setErroForm(null);
    setEnviando(true);
    try {
      const criada = await cadastrarCrianca({ nome, data_nascimento: nascimento });
      definir([...(lista ?? []), criada]);
      setNova(criada);
      setNome("");
      setNascimento("");
      setAberto(false);
      setTimeout(() => botaoAbrir.current?.focus(), 0);
    } catch (err) {
      setErroForm(err);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="sb-pagina" aria-labelledby="titulo-criancas">
      <div className="sb-titulo-linha">
        <h1 id="titulo-criancas">Crianças</h1>
        {!aberto && <BotaoAdesivo ref={botaoAbrir} variante="primario" icone="mais" onClick={abrir}>Cadastrar criança</BotaoAdesivo>}
      </div>

      {nova && (
        <MensagemErro tipo="aviso" mensagem={`Cadastro de ${nova.nome} feito. A criança está aguardando turma e você já pode preencher a ficha de saúde.`}>
          <BotaoAdesivo href={`/pais/criancas/${nova.id}`} icone="editar">Preencher ficha de saúde</BotaoAdesivo>
        </MensagemErro>
      )}

      {aberto && (
        <Cartao titulo="Cadastrar criança">
          <form className="sb-formulario" onSubmit={enviar}>
            <label>
              Nome da criança
              <input
                ref={campoNome} name="nome" required autoComplete="off" value={nome}
                onChange={(e) => setNome(e.target.value)}
                aria-invalid={erroForm ? "true" : undefined} aria-describedby={erroForm ? "erro-crianca" : undefined}
              />
            </label>
            <label>
              Data de nascimento
              <input
                type="date" name="data_nascimento" required max={hoje} value={nascimento}
                onChange={(e) => setNascimento(e.target.value)}
                aria-invalid={erroForm ? "true" : undefined} aria-describedby={erroForm ? "erro-crianca" : undefined}
              />
            </label>
            <p>Depois do cadastro, a coordenação coloca a criança em uma turma.</p>
            {erroForm && <MensagemErro id="erro-crianca" erro={erroForm} />}
            <div className="sb-formulario__acoes">
              <BotaoAdesivo type="submit" variante="primario" disabled={enviando}>{enviando ? "Cadastrando…" : "Cadastrar"}</BotaoAdesivo>
              <BotaoAdesivo onClick={fechar} disabled={enviando}>Cancelar</BotaoAdesivo>
            </div>
          </form>
        </Cartao>
      )}

      {carregando && <Carregando rotulo="Buscando suas crianças…" bloco />}
      {erro && <MensagemErro erro={erro} aoTentarDeNovo={() => recarregar()} />}

      {lista && lista.length === 0 && !aberto && (
        <Cartao como="div" className="sb-vazio">
          <p>Você ainda não cadastrou nenhuma criança.</p>
        </Cartao>
      )}

      {lista && lista.length > 0 && (
        <ul className="sb-lista-criancas">
          {lista.map((c) => (
            <Cartao como="li" key={c.id} className="sb-crianca">
              <span className="sb-avatar sb-avatar--grande" aria-hidden="true">{iniciais(c.nome)}</span>
              <div className="sb-crianca__dados">
                <h2>{c.nome}</h2>
                <p>
                  {idadeTexto(c.data_nascimento, hoje)} · nasceu em {dataBR(c.data_nascimento)}
                </p>
                <p>
                  <span className={`sb-turma-etiqueta${c.turma_id == null ? " sb-turma-etiqueta--espera" : ""}`}>
                    {c.turma_id == null ? "Aguardando turma" : "Já tem turma"}
                  </span>
                </p>
              </div>
              <div className="sb-crianca__acoes">
                <BotaoAdesivo href={`/pais/criancas/${c.id}`} icone="editar">
                  Ficha de saúde<span className="sb-so-leitor"> de {c.nome}</span>
                </BotaoAdesivo>
                <BotaoAdesivo href={`/pais/hoje?crianca=${c.id}`} variante="discreto" icone="agenda">
                  Ver o dia<span className="sb-so-leitor"> de {c.nome}</span>
                </BotaoAdesivo>
              </div>
            </Cartao>
          ))}
        </ul>
      )}
    </main>
  );
}
