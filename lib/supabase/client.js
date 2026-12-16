// Cliente Supabase para componentes que rodam no navegador ("use client").
// Base do projeto (T00): ninguém edita na Fase 1.
import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_URL, SUPABASE_ANON_KEY, exigirConfiguracao } from "./config.js";

export function criarClienteNavegador() {
  exigirConfiguracao();
  return createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}
