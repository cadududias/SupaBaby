// Cliente Supabase para Server Components, Server Actions e rotas em app/api.
// Usa o cookie de sessão do usuário, então o RLS do banco vale em toda consulta.
// Base do projeto (T00): ninguém edita na Fase 1.
import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_URL, SUPABASE_ANON_KEY, exigirConfiguracao } from "./config.js";

export async function criarClienteServidor() {
  exigirConfiguracao();
  const cookieStore = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(lista) {
        try {
          lista.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Component não grava cookie; o proxy.js renova a sessão.
        }
      },
    },
  });
}
