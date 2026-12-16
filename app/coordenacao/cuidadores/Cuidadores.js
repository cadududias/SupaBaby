"use client";

import { useId, useRef, useState } from "react";
import { atribuirTurma, criarCuidador, listarCuidadores, listarTurmas } from "@/lib/exemplos/api";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Cartao from "@/components/ui/Cartao";
import Carregando from "@/components/ui/Carregando";
import MensagemErro from "@/components/ui/MensagemErro";
import useCarga from "@/components/pais/useCarga";
import { plural } from "@/components/coordenacao/rotulos";

const carregar = async () => {
  const [cuidadores, turmas] = await Promise.all([listarCuidadores(), listarTurmas()]);
  return { cuidadores, turmas };
};

/** RF05: cuidadores (nascem aprovados e sem turma) e atribuição a turmas já criadas. */
export default function Cuidadores() {
  const { dados, erro, carregando, recarregar, definir } = useCarga(carregar, "cuidadores");
  const idErroForm = useId();
  const titulo = useRef(null);
  const campoNome = useRef(null);
  const campoEmail = useRef(null);
  const [form, setForm] = useState({ nome: "", email: "", telefone: "" });
  const [enviando, setEnviando] = useState(false);
  const [erroForm, setErroForm] = useState(null);
  const [criado, setCriado] = useState(null);
  const [escolhas, setEscolhas] = useState({});
  const [ocupado, setOcupado] = useState(null);
  const [erroAtribuir, setErroAtribuir] = useState({ id: null, erro: null });
  const [resultado, setResultado] = useState("");

  const muda = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));

  async function cadastrar(e) {
    e.preventDefault();
    if (enviando) return;
    setErroForm(null);
    setCriado(null);
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      setErroForm({ codigo: "EMAIL_INVALIDO", mensagem: "Informe o e-mail completo, como nome@creche.com.br." });
      campoEmail.current?.focus();
      return;
    }
    setEnviando(true);
    try {
      const novo = await criarCuidador(form);
      // A lista não traz telefone no retorno do POST; usamos o que foi digitado.
      definir((d) => (d ? { ...d, cuidadores: [...d.cuidadores, { id: novo.id, nome: novo.nome, telefone: form.telefone.trim() || null, turma_ids: novo.turma_ids }] } : d));
      if (!dados) recarregar({ silencioso: true });
      setCriado(novo);
      setForm({ nome: "", email: "", telefone: "" });
      campoNome.current?.focus();
    } catch (err) {
      setErroForm(err);
      (err?.codigo === "EMAIL_EM_USO" ? campoEmail : campoNome).current?.focus();
    } finally {
      setEnviando(false);
    }
  }

  async function atribuir(cuidador) {
    const turmaId = escolhas[cuidador.id];
    if (ocupado != null || !turmaId) return;
    setErroAtribuir({ id: null, erro: null });
    setResultado("");
    setOcupado(cuidador.id);
    try {
      await atribuirTurma(cuidador.id, Number(turmaId));
      const turma = dados.turmas.find((t) => t.id === Number(turmaId));
      definir((d) => ({
        ...d,
        cuidadores: d.cuidadores.map((c) => (c.id === cuidador.id ? { ...c, turma_ids: [...new Set([...c.turma_ids, Number(turmaId)])] } : c)),
      }));
      setEscolhas((x) => ({ ...x, [cuidador.id]: "" }));
      setTimeout(() => (document.getElementById(`turma-cuidador-${cuidador.id}`) ?? titulo.current)?.focus(), 0);
      setResultado(`${cuidador.nome} agora também atende ${turma?.nome ?? "a turma"}.`);
    } catch (err) {
      setErroAtribuir({ id: cuidador.id, erro: err });
      if (err?.codigo === "NAO_ENCONTRADO") await recarregar({ silencioso: true });
    } finally {
      setOcupado(null);
    }
  }

  const emailRuim = erroForm?.codigo === "EMAIL_EM_USO" || erroForm?.codigo === "EMAIL_INVALIDO";

  return (
    <main className="sb-pagina sb-pagina--larga" aria-labelledby="titulo-cuidadores">
      <div>
        <h1 id="titulo-cuidadores" ref={titulo} tabIndex={-1}>Cuidadores</h1>
        {dados && <p>{plural(dados.cuidadores.length, "cuidador cadastrado", "cuidadores cadastrados")}.</p>}
      </div>

      <Cartao titulo="Novo cuidador">
        <form className="sb-formulario" onSubmit={cadastrar}>
          <div className="sb-duas-colunas">
            <label>
              Nome
              <input ref={campoNome} name="nome" required autoComplete="off" value={form.nome} onChange={muda("nome")} aria-invalid={erroForm?.codigo === "DADOS_INVALIDOS" ? "true" : undefined} aria-describedby={erroForm && !emailRuim ? idErroForm : undefined} />
            </label>
            <label>
              E-mail
              <input
                ref={campoEmail} name="email" type="email" required autoComplete="off" value={form.email} onChange={muda("email")}
                aria-invalid={emailRuim ? "true" : undefined} aria-describedby={emailRuim ? idErroForm : undefined}
              />
            </label>
            <label>
              Telefone (opcional)
              <input name="telefone" type="tel" autoComplete="off" value={form.telefone} onChange={muda("telefone")} />
            </label>
          </div>
          {erroForm && <MensagemErro id={idErroForm} erro={erroForm} />}
          <div className="sb-formulario__acoes">
            <BotaoAdesivo type="submit" variante="primario" icone="mais" aria-disabled={enviando || undefined}>{enviando ? "Cadastrando…" : "Cadastrar cuidador"}</BotaoAdesivo>
          </div>
        </form>
        <div role="status" aria-live="polite">
          {criado && (
            <p>
              <strong>Cadastro de {criado.nome} criado e aprovado, sem turma.</strong> Atribua uma turma abaixo para a pessoa ver as crianças.
            </p>
          )}
        </div>
        <MensagemErro tipo="aviso" mensagem="Primeiro acesso em aberto: o cadastro cria o login sem senha e a API não devolve senha, link nem convite. A forma de entrega ainda não foi decidida. Combine com a equipe antes de avisar a pessoa." />
      </Cartao>

      {carregando && <Carregando rotulo="Buscando cuidadores…" bloco />}
      {erro && <MensagemErro erro={erro} aoTentarDeNovo={() => recarregar()} />}
      <div role="status" aria-live="polite">{resultado && <p><strong>{resultado}</strong></p>}</div>

      {dados && dados.cuidadores.length === 0 && (
        <Cartao como="div" className="sb-vazio"><p>Nenhum cuidador ainda. Cadastre o primeiro acima.</p></Cartao>
      )}

      {dados && dados.cuidadores.length > 0 && (
        <ul className="sb-lista-coord">
          {dados.cuidadores.map((c) => {
            const minhas = dados.turmas.filter((t) => c.turma_ids.includes(t.id));
            const livres = dados.turmas.filter((t) => !c.turma_ids.includes(t.id));
            const idErro = `erro-atribuir-${c.id}`;
            const meuErro = erroAtribuir.id === c.id ? erroAtribuir.erro : null;
            return (
              <Cartao como="li" key={c.id} className="sb-linha-coord">
                <div className="sb-linha-coord__dados">
                  <h2>{c.nome}</h2>
                  <p>{c.telefone ? `${c.telefone} · ` : ""}{minhas.length ? `Turmas: ${minhas.map((t) => t.nome).join(", ")}` : "Sem turma"}</p>
                </div>
                {livres.length > 0 ? (
                  <div className="sb-linha-coord__acoes sb-linha-coord__acoes--form">
                    <label>
                      <span className="sb-so-leitor">Atribuir turma a {c.nome}</span>
                      <select
                        id={`turma-cuidador-${c.id}`}
                        value={escolhas[c.id] ?? ""} onChange={(e) => setEscolhas((x) => ({ ...x, [c.id]: e.target.value }))}
                        aria-describedby={meuErro ? idErro : undefined}
                      >
                        <option value="">Escolha a turma</option>
                        {livres.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
                      </select>
                    </label>
                    <BotaoAdesivo icone="turma" disabled={!escolhas[c.id]} aria-disabled={ocupado != null || undefined} onClick={() => atribuir(c)}>
                      {ocupado === c.id ? "Atribuindo…" : "Atribuir"}<span className="sb-so-leitor">: {c.nome}</span>
                    </BotaoAdesivo>
                  </div>
                ) : (
                  <p>{dados.turmas.length === 0 ? "Crie uma turma para poder atribuir." : "Já atende todas as turmas."}</p>
                )}
                {meuErro && <MensagemErro id={idErro} erro={meuErro} className="sb-linha-coord__erro" />}
              </Cartao>
            );
          })}
        </ul>
      )}
    </main>
  );
}
