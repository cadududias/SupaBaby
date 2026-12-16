// Lê as variáveis do Supabase. Base do projeto (T00): ninguém edita na Fase 1.

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export function supabaseConfigurado() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export function exigirConfiguracao() {
  if (!supabaseConfigurado()) {
    throw new Error(
      "Supabase não configurado: copie .env.example para .env.local e preencha NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }
}
