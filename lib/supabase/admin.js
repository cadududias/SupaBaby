// Cliente com a chave de serviço: IGNORA o RLS.
// Uso permitido só em POST /api/cuidadores (RF05), depois de conferir que quem chama
// é coordenador aprovado. Nunca importe este arquivo em código que roda no navegador.
// Base do projeto (T00): ninguém edita na Fase 1.
import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./config.js";

export function criarClienteAdmin() {
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !chave) {
    throw new Error("Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env.local.");
  }
  return createClient(SUPABASE_URL, chave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
