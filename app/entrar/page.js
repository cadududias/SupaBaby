"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { entrar } from "@/lib/exemplos/sessao";
import { buscarMe } from "@/lib/exemplos/api";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import MensagemErro from "@/components/ui/MensagemErro";
import { destinoDe } from "@/components/acesso/destino";

export default function Entrar() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [tremer, setTremer] = useState(0);
  const vivo = useRef(true);

  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
    };
  }, []);

  async function enviar(e) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await entrar(email, senha);
      const destino = destinoDe(await buscarMe());
      if (vivo.current) router.replace(destino);
    } catch (err) {
      setErro(err);
      setTremer((n) => n + 1);
      setEnviando(false);
      document.getElementById("senha")?.focus();
    }
  }

  return (
    <main className="sb-acesso">
      <form className="sb-acesso__cartao sb-entra" onSubmit={enviar} noValidate={false} aria-labelledby="titulo-entrar">
        <img src="/simbolo.svg" alt="" width="64" height="64" className="sb-acesso__simbolo" />
        <div>
          <h1 id="titulo-entrar">Entrar no SupaBaby</h1>
          <p>Use seu e-mail e sua senha.</p>
        </div>
        <label>
          E-mail
          <input type="email" name="email" autoComplete="email" required value={email}
            onChange={(e) => setEmail(e.target.value)} aria-invalid={erro ? "true" : undefined} aria-describedby={erro ? "erro-entrar" : undefined} />
        </label>
        <label>
          Senha
          <input id="senha" type="password" name="senha" autoComplete="current-password" required value={senha}
            onChange={(e) => setSenha(e.target.value)} aria-invalid={erro ? "true" : undefined}
            aria-describedby={erro ? "erro-entrar" : undefined} />
        </label>
        {erro && (
          <div key={tremer} className="sb-tremer">
            <MensagemErro id="erro-entrar" erro={erro} />
          </div>
        )}
        <BotaoAdesivo type="submit" variante="primario" grande bloco disabled={enviando}>
          {enviando ? "Entrando…" : "Entrar"}
        </BotaoAdesivo>
        <BotaoAdesivo href="/pedir-cadastro" bloco>Pedir cadastro</BotaoAdesivo>
        <small>Nesta fase de testes, use um e-mail @supababy.test e a senha demo.</small>
      </form>
    </main>
  );
}
