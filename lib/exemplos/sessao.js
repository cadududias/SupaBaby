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

/**
 * Entra com e-mail e senha (assíncrona, como o Supabase Auth no T21).
 * Qualquer e-mail @supababy.test com a senha "demo" entra. Se ainda não houver perfil, a sessão fica sem perfil:
 * buscarMe() devolve null e a pessoa pode pedir cadastro. Senha ou domínio errado lança ErroApi CREDENCIAIS_INVALIDAS (401).
 * Devolve o usuário do exemplo ou null (sessão sem perfil).
 */
export async function entrar(email, senha) {
  const alvo = String(email ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@supababy\.test$/.test(alvo) || senha !== SENHA) throw erroApi("CREDENCIAIS_INVALIDAS");
  try {
    window.sessionStorage.setItem(CHAVE, alvo);
  } catch {}
  return db.usuarios.find((u) => u.email === alvo) || null;
}

export async function sair() {
  try {
    window.sessionStorage.removeItem(CHAVE);
  } catch {}
}

/** E-mail da sessão, mesmo sem perfil. Só no navegador. */
export function emailAtual() {
  return typeof window === "undefined" ? null : ler();
}

/** Usuário da sessão (objeto de lib/exemplos/dados.js) ou null, sem sessão ou sem perfil. Só no navegador. */
export function usuarioAtual() {
  if (typeof window === "undefined") return null;
  const email = ler();
  return db.usuarios.find((u) => u.email === email) || null;
}
