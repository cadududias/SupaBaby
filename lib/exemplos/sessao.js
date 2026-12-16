// Login simulado, como no protótipo. A senha é "demo" para todos os e-mails @supababy.test.
// Guarda só o e-mail em sessionStorage (some ao fechar a aba). No T21 isso vira o Supabase Auth.
import { db } from "./dados.js";
import { erroApi } from "./erro.js";

const CHAVE = "supababy:sessao";
const SENHA = "demo";

function ler() {
  try {
    return window.sessionStorage.getItem(CHAVE);
  } catch {
    return null;
  }
}

/** Entra com e-mail e senha. Lança ErroApi CREDENCIAIS_INVALIDAS (401) se não conferir. Devolve o usuário. */
export function entrar(email, senha) {
  const alvo = String(email ?? "").trim().toLowerCase();
  const usuario = db.usuarios.find((u) => u.email === alvo);
  if (!usuario || senha !== SENHA) throw erroApi("CREDENCIAIS_INVALIDAS");
  try {
    window.sessionStorage.setItem(CHAVE, usuario.email);
  } catch {}
  return usuario;
}

export function sair() {
  try {
    window.sessionStorage.removeItem(CHAVE);
  } catch {}
}

/** Usuário da sessão (objeto de lib/exemplos/dados.js) ou null. Só no navegador. */
export function usuarioAtual() {
  if (typeof window === "undefined") return null;
  const email = ler();
  return db.usuarios.find((u) => u.email === email) || null;
}
