// Next.js 16: proxy.js substitui o antigo middleware.js.
// Base do projeto (T00): ninguém edita na Fase 1.
import { atualizarSessao } from "@/lib/supabase/proxy.js";

export async function proxy(request) {
  return atualizarSessao(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2)$).*)"],
};
