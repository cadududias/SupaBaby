import { criarClienteAdmin } from "@/lib/supabase/admin.js";
import { comSessao } from "@/lib/api/sessao.js";
import { corpo, exigir, texto } from "@/lib/api/entrada.js";
import { consultar, traduzirErroBanco } from "@/lib/api/erros-banco.js";
import { falha, ok } from "@/lib/api/respostas.js";

export async function GET() {
  return comSessao({ papeis: ["coordenador"] }, async ({ supabase }) => {
    const cuidadores = await consultar(supabase.from("usuarios")
      .select("id,nome,telefone,cuidadores_turmas(turma_id)").eq("papel", "cuidador").order("nome"));
    return ok(cuidadores.map(({ cuidadores_turmas, ...pessoa }) => ({
      ...pessoa, turma_ids: cuidadores_turmas.map(vinculo => vinculo.turma_id),
    })));
  });
}

export async function POST(request) {
  return comSessao({ papeis: ["coordenador"] }, async () => {
    const dados = await corpo(request);
    const nome = texto(dados.nome, true);
    const email = texto(dados.email, true);
    const telefone = texto(dados.telefone);
    exigir(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));

    // O modo do primeiro acesso continua em aberto (docs/06-tasks.md, seção 6).
    const admin = criarClienteAdmin();
    const { data, error } = await admin.auth.admin.createUser({
      email, email_confirm: true, user_metadata: { nome },
    });
    if (error) {
      if (["email_exists", "user_already_exists"].includes(error.code)) return falha("EMAIL_EM_USO");
      return falha(error.status === 422 ? "DADOS_INVALIDOS" : "ERRO_INTERNO");
    }
    const id = data.user.id;
    const status_cadastro = "aprovado";
    const perfil = await admin.from("usuarios").insert({ id, nome, telefone, papel: "cuidador", status_cadastro });
    if (perfil.error) {
      const exclusao = await admin.auth.admin.deleteUser(id);
      if (exclusao.error) console.error("Falha ao desfazer login de cuidador", exclusao.error.code);
      return traduzirErroBanco(perfil.error);
    }
    return ok({ id, nome, status_cadastro, turma_ids: [] }, 201);
  });
}
