// Renova a sessão do Supabase a cada requisição. Chamado pelo proxy.js da raiz.
// Base do projeto (T00): ninguém edita na Fase 1.
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_URL, SUPABASE_ANON_KEY, supabaseConfigurado } from "./config.js";

export async function atualizarSessao(request) {
  let response = NextResponse.next({ request });
  if (!supabaseConfigurado()) return response;

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(lista, cabecalhos) {
        lista.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        lista.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(cabecalhos || {}).forEach(([nome, valor]) => response.headers.set(nome, valor));
      },
    },
  });

  // Não coloque código entre a criação do cliente e esta chamada.
  await supabase.auth.getClaims();
  return response;
}
