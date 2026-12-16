"use client";

import { useRef, useState } from "react";
import { ErroApi, buscarFichaSaude, listarCriancas, salvarFichaSaude } from "@/lib/exemplos/api";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Cartao from "@/components/ui/Cartao";
import Carregando from "@/components/ui/Carregando";
import MensagemErro from "@/components/ui/MensagemErro";
import useCarga from "@/components/pais/useCarga";

const SANGUE = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const CAMPOS = ["alergias", "restricoes_alimentares", "condicoes_saude", "tipo_sanguineo", "plano_saude", "pediatra_nome", "pediatra_telefone"];
const VAZIA = Object.fromEntries(CAMPOS.map((c) => [c, ""]));
const paraForm = (ficha) => Object.fromEntries(CAMPOS.map((c) => [c, ficha?.[c] ?? ""]));

async function carregar(id) {
  // A criança vem da lista do próprio usuário: fora do vínculo é igual a inexistente (404).
  const [criancas, ficha] = await Promise.all([listarCriancas(), buscarFichaSaude(id)]);
  const crianca = criancas.find((c) => c.id === Number(id));
  if (!crianca) throw new ErroApi(404, "NAO_ENCONTRADO", "Registro não encontrado.");
  return { crianca, ficha };
}

function Pilulas({ titulo, texto }) {
  return (
    <div>
      <h3>{titulo}</h3>
      {texto ? <p className="sb-chip-grande">{texto}</p> : <p>Nada informado.</p>}
    </div>
  );
}

function Item({ rotulo, valor }) {
  return (
    <>
      <dt>{rotulo}</dt>
      <dd>{valor || "Não informado"}</dd>
    </>
  );
}

export default function Ficha({ id }) {
  const { dados, erro, carregando, recarregar, definir } = useCarga(() => carregar(id), id);
  const [editando, setEditando] = useState(false);
  const [form, setForm] = useState(VAZIA);
  const [enviando, setEnviando] = useState(false);
  const [erroForm, setErroForm] = useState(null);
  const [salvo, setSalvo] = useState(false);
  const botaoEditar = useRef(null);
  const primeiroCampo = useRef(null);

  const crianca = dados?.crianca;
  const ficha = dados?.ficha;

  function editar() {
    setForm(paraForm(ficha));
    setErroForm(null);
    setSalvo(false);
    setEditando(true);
    setTimeout(() => primeiroCampo.current?.focus(), 0);
  }

  function cancelar() {
    setEditando(false);
    setErroForm(null);
    setTimeout(() => botaoEditar.current?.focus(), 0);
  }

  async function salvar(e) {
    e.preventDefault();
    setErroForm(null);
    setEnviando(true);
    try {
      const nova = await salvarFichaSaude(id, Object.fromEntries(CAMPOS.map((c) => [c, form[c].trim() || null])));
      definir({ crianca, ficha: nova });
      setSalvo(true);
      setEditando(false);
      setTimeout(() => botaoEditar.current?.focus(), 0);
    } catch (err) {
      setErroForm(err);
    } finally {
      setEnviando(false);
    }
  }

  const mudar = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));
  const tituloFicha = crianca ? `Ficha de saúde de ${crianca.nome}` : "Ficha de saúde";

  return (
    <main className="sb-pagina" aria-labelledby="titulo-ficha">
      <BotaoAdesivo href="/pais/criancas" variante="discreto" icone="esquerda" className="sb-voltar">Crianças</BotaoAdesivo>
      <h1 id="titulo-ficha">{tituloFicha}</h1>

      {carregando && <Carregando rotulo="Abrindo a ficha…" bloco />}
      {erro && <MensagemErro erro={erro} aoTentarDeNovo={erro.status === 404 ? undefined : () => recarregar()} />}

      {salvo && <MensagemErro tipo="aviso" mensagem="Ficha salva." />}

      {crianca && !editando && (
        <>
          {!ficha && <MensagemErro tipo="aviso" mensagem="A ficha ainda está em branco. Preencha para a equipe saber das alergias e dos cuidados." />}
          <Cartao titulo="Alergias e restrições">
            <div className="sb-ficha-pilulas">
              <Pilulas titulo="Alergias" texto={ficha?.alergias} />
              <Pilulas titulo="Restrições alimentares" texto={ficha?.restricoes_alimentares} />
            </div>
          </Cartao>
          <Cartao titulo="Saúde e contatos">
            <dl className="sb-lista-def">
              <Item rotulo="Condições de saúde" valor={ficha?.condicoes_saude} />
              <Item rotulo="Tipo sanguíneo" valor={ficha?.tipo_sanguineo} />
              <Item rotulo="Plano de saúde" valor={ficha?.plano_saude} />
              <Item rotulo="Pediatra" valor={ficha?.pediatra_nome} />
              <Item rotulo="Telefone do pediatra" valor={ficha?.pediatra_telefone} />
            </dl>
          </Cartao>
          <BotaoAdesivo ref={botaoEditar} variante="primario" icone="editar" bloco onClick={editar}>
            {ficha ? "Editar ficha" : "Preencher ficha"}
          </BotaoAdesivo>
        </>
      )}

      {crianca && editando && (
        <Cartao titulo="Editar ficha">
          <form className="sb-formulario" onSubmit={salvar}>
            <label>
              Alergias
              <textarea ref={primeiroCampo} name="alergias" rows={3} value={form.alergias} onChange={mudar("alergias")} />
            </label>
            <label>
              Restrições alimentares
              <textarea name="restricoes_alimentares" rows={3} value={form.restricoes_alimentares} onChange={mudar("restricoes_alimentares")} />
            </label>
            <label>
              Condições de saúde
              <textarea name="condicoes_saude" rows={3} value={form.condicoes_saude} onChange={mudar("condicoes_saude")} />
            </label>
            <label>
              Tipo sanguíneo
              <select name="tipo_sanguineo" value={form.tipo_sanguineo} onChange={mudar("tipo_sanguineo")}>
                <option value="">Não informado</option>
                {SANGUE.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label>
              Plano de saúde
              <input name="plano_saude" autoComplete="off" value={form.plano_saude} onChange={mudar("plano_saude")} />
            </label>
            <label>
              Nome do pediatra
              <input name="pediatra_nome" autoComplete="off" value={form.pediatra_nome} onChange={mudar("pediatra_nome")} />
            </label>
            <label>
              Telefone do pediatra
              <input type="tel" name="pediatra_telefone" autoComplete="off" value={form.pediatra_telefone} onChange={mudar("pediatra_telefone")} />
            </label>
            {erroForm && <MensagemErro erro={erroForm} />}
            <div className="sb-formulario__acoes">
              <BotaoAdesivo type="submit" variante="primario" disabled={enviando}>{enviando ? "Salvando…" : "Salvar ficha"}</BotaoAdesivo>
              <BotaoAdesivo onClick={cancelar} disabled={enviando}>Cancelar</BotaoAdesivo>
            </div>
          </form>
        </Cartao>
      )}
    </main>
  );
}
