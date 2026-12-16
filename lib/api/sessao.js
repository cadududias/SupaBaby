import { criarClienteServidor } from "@/lib/supabase/server.js";
import { traduzirErroBanco } from "./erros-banco.js";
import { falha } from "./respostas.js";

export async function exigirSessao({ papeis, aprovado = true, semPerfil = false } = {}) {
  const supabase = await criarClienteServidor();
  const { data: { user: usuario }, error: erroAuth } = await supabase.auth.getUser();
  if (erroAuth && erroAuth.status >= 500) return { resposta: falha("ERRO_INTERNO") };
  if (!usuario) return { resposta: falha("SEM_SESSAO") };

  const { data: perfil, error } = await supabase.from("usuarios")
    .select("id,nome,papel,status_cadastro").eq("id", usuario.id).maybeSingle();
  if (error) return { resposta: traduzirErroBanco(error) };
  if (!perfil && !semPerfil) return { resposta: falha("ACESSO_NEGADO") };
  if (aprovado && perfil?.status_cadastro !== "aprovado") {
    return { resposta: falha(perfil?.status_cadastro === "pendente" ? "CADASTRO_PENDENTE" : "CADASTRO_RECUSADO") };
  }
  if (papeis && !papeis.includes(perfil?.papel)) return { resposta: falha("ACESSO_NEGADO") };
  return { supabase, usuario, perfil };
}

export async function comSessao(opcoes, executar) {
  try {
    const sessao = await exigirSessao(opcoes);
    if (sessao.resposta) {
      if (sessao.resposta.status === 403 && opcoes.mensagemNegado) {
        return falha("ACESSO_NEGADO", opcoes.mensagemNegado);
      }
      return sessao.resposta;
    }
    return await executar(sessao);
  } catch (erro) {
    if (erro instanceof Response) return erro;
    console.error("Falha na API", erro.name, erro.code);
    return falha("ERRO_INTERNO");
  }
}
