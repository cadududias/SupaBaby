import { podePedirCadastro } from "@/lib/regras.js";
import { comSessao } from "@/lib/api/sessao.js";
import { corpo, exigir, texto } from "@/lib/api/entrada.js";
import { consultar } from "@/lib/api/erros-banco.js";
import { falha, ok } from "@/lib/api/respostas.js";

export async function POST(request) {
  return comSessao({ aprovado: false, semPerfil: true }, async ({ supabase, perfil }) => {
    if (!podePedirCadastro(perfil?.status_cadastro)) return falha("CADASTRO_JA_PEDIDO");
    const dados = await corpo(request);
    const id = await consultar(supabase.rpc("pedir_cadastro", {
      p_nome: texto(dados.nome, true), p_telefone: texto(dados.telefone),
    }), { conflito: "CADASTRO_JA_PEDIDO" });
    return ok({ id, status: "pendente" }, 201);
  });
}

export async function GET(request) {
  return comSessao({ papeis: ["coordenador"] }, async ({ supabase }) => {
    const status = new URL(request.url).searchParams.get("status") ?? "pendente";
    exigir(status === "pendente");
    const pedidos = await consultar(supabase.from("pedidos_cadastro")
      .select("id,usuario_id,pedido_em,status,usuarios!usuario_id(nome,telefone)")
      .eq("status", status).order("pedido_em"));
    return ok(pedidos.map(({ usuarios, ...pedido }) => ({ ...pedido, ...usuarios })));
  });
}
