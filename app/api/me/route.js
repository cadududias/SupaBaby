import { comSessao } from "@/lib/api/sessao.js";
import { ok } from "@/lib/api/respostas.js";

export async function GET() {
  return comSessao({ aprovado: false, semPerfil: true }, ({ perfil }) => ok(perfil));
}
