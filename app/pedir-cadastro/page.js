"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { criarLogin, usuarioAtual } from "@/lib/exemplos/sessao";
import { buscarMe, pedirCadastro } from "@/lib/exemplos/api";
import { erroApi } from "@/lib/exemplos/erro";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Carregando from "@/components/ui/Carregando";
import MensagemErro from "@/components/ui/MensagemErro";
import { soltarConfete } from "@/components/acesso/confete";
import { destinoDe } from "@/components/acesso/destino";

export default function PedirCadastro() {
  const router = useRouter();
  const botao = useRef(null);
  const [pronto, setPronto] = useState(false);
  const [emailSessao, setEmailSessao] = useState(null);
  const [confirmarEmail, setConfirmarEmail] = useState(false);
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [feito, setFeito] = useState(false);
  const timer = useRef(null);
  const vivo = useRef(true);

  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  useEffect(() => {
    let ativo = true;
    usuarioAtual().then(async usuario => {
      if (!ativo || !usuario) return;
      const me = await buscarMe();
      if (!ativo) return;
      if (me && me.status_cadastro !== "recusado") return router.replace(destinoDe(me));
      setEmailSessao(usuario.email);
      if (me) setNome(me.nome);
    }).catch(err => ativo && setErro(err)).finally(() => ativo && setPronto(true));
    return () => {
      ativo = false;
    };
  }, [router]);

  async function enviar(e) {
    e.preventDefault();
    if (enviando || feito) return;
    setErro(null);
    setEnviando(true);
    try {
      if (!nome.trim()) throw erroApi("DADOS_INVALIDOS");
      if (!emailSessao) {
        const comSessao = await criarLogin(email, senha, nome, telefone);
        setSenha("");
        if (!comSessao) {
          setConfirmarEmail(true);
          return;
        }
        setEmailSessao(email.trim());
      }
      await pedirCadastro({ nome, telefone: telefone.trim() || undefined });
      setFeito(true);
      soltarConfete(botao.current);
      timer.current = setTimeout(() => vivo.current && router.replace("/aguardando"), 1300);
    } catch (err) {
      setErro(err);
      setEnviando(false);
    }
  }

  if (confirmarEmail) {
    return (
      <main className="sb-acesso">
        <section className="sb-acesso__cartao sb-entra" role="status">
          <h1>Confira seu e-mail</h1>
          <p>Confirme o link enviado para {email} e entre no SupaBaby para concluir o pedido de cadastro.</p>
          <p>Se você já tem uma conta, entre com sua senha.</p>
          <BotaoAdesivo href="/entrar" variante="primario" bloco>Entrar</BotaoAdesivo>
        </section>
      </main>
    );
  }

  if (!pronto) {
    return (
      <main className="sb-acesso">
        <Carregando rotulo="Abrindo…" bloco />
      </main>
    );
  }

  return (
    <main className="sb-acesso">
      <form className="sb-acesso__cartao sb-entra" onSubmit={enviar} aria-labelledby="titulo-pedir">
        <img src="/simbolo.svg" alt="" width="64" height="64" className="sb-acesso__simbolo" />
        <div>
          <h1 id="titulo-pedir">Pedir cadastro</h1>
          <p>A coordenação precisa aprovar o pedido antes do primeiro acesso.</p>
        </div>
        <label>
          Nome completo
          <input name="nome" autoComplete="name" required value={nome} onChange={(e) => setNome(e.target.value)} />
        </label>
        <label>
          Telefone (opcional)
          <input type="tel" name="telefone" autoComplete="tel" value={telefone} onChange={(e) => setTelefone(e.target.value)} />
        </label>
        {emailSessao ? (
          <label>
            E-mail
            <input type="email" value={emailSessao} readOnly />
          </label>
        ) : (
          <>
            <label>
              E-mail
              <input type="email" name="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label>
              Senha
              <input type="password" name="senha" autoComplete="new-password" required value={senha} onChange={(e) => setSenha(e.target.value)} />
            </label>
          </>
        )}
        {erro && (
          <MensagemErro erro={erro}>
            {erro.codigo === "CADASTRO_JA_PEDIDO" && <BotaoAdesivo href="/aguardando" variante="discreto">Ver meu cadastro</BotaoAdesivo>}
          </MensagemErro>
        )}
        <BotaoAdesivo ref={botao} type="submit" variante="primario" grande bloco aria-disabled={enviando || feito}
          icone={feito ? "visto" : undefined}>
          {feito ? "Pedido enviado" : enviando ? "Enviando…" : "Enviar pedido"}
        </BotaoAdesivo>
        <p role="status" className="sb-so-leitor">{feito ? "Pedido enviado. Aguarde a aprovação do coordenador." : ""}</p>
        <BotaoAdesivo href="/entrar" variante="discreto" bloco aria-disabled={enviando || feito}>Voltar para entrar</BotaoAdesivo>
      </form>
    </main>
  );
}
