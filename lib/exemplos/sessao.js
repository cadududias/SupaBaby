import { criarClienteNavegador } from "../supabase/client.js";
import { buscarMe, pedirCadastro } from "./api.js";
import { erroApi } from "./erro.js";

function erroAuth(error) {
  if (error.code === "invalid_credentials") return erroApi("CREDENCIAIS_INVALIDAS");
  if (error.code === "email_not_confirmed") return erroApi("DADOS_INVALIDOS", "Confirme seu e-mail antes de entrar.");
  if (error.code === "weak_password") return erroApi("DADOS_INVALIDOS", "Escolha uma senha mais forte.");
  if (error.code === "user_already_exists") return erroApi("EMAIL_EM_USO");
  if (error.status === 429) return erroApi("ERRO_INTERNO", "Aguarde alguns minutos para tentar novamente.");
  return erroApi("ERRO_INTERNO");
}

export async function entrar(email, senha) {
  const { data, error } = await criarClienteNavegador().auth.signInWithPassword({
    email: email.trim(), password: senha,
  });
  if (error) throw erroAuth(error);
  return perfilAoEntrar(data.user);
}

export async function criarLogin(email, senha, nome, telefone) {
  const { data, error } = await criarClienteNavegador().auth.signUp({
    email: email.trim(), password: senha,
    options: {
      emailRedirectTo: window.location.origin + "/",
      data: { pedido_cadastro: { nome: nome.trim(), telefone: telefone.trim() || null } },
    },
  });
  if (error) throw erroAuth(error);
  return Boolean(data.session);
}

export async function usuarioAtual() {
  // Também aguarda o processamento do código PKCE ao voltar pelo link do e-mail.
  const { data, error } = await criarClienteNavegador().auth.getUser();
  if (error && error.name !== "AuthSessionMissingError" && error.status !== 401) throw erroAuth(error);
  return data.user;
}

export async function perfilAoEntrar(usuario) {
  if (!usuario) throw erroApi("SEM_SESSAO");
  const perfil = await buscarMe();
  if (perfil) return perfil;
  // Com confirmação de e-mail o signUp não cria sessão. Só retomar os dados do formulário.
  // A aprovação e o papel são sempre definidos pelo servidor.
  const pedido = usuario.user_metadata?.pedido_cadastro;
  if (!pedido?.nome) return null;
  try {
    await pedirCadastro({ nome: pedido.nome, telefone: pedido.telefone });
  } catch (e) {
    if (e.codigo !== "CADASTRO_JA_PEDIDO") throw e;
  }
  return buscarMe();
}

export async function sair() {
  const { error } = await criarClienteNavegador().auth.signOut({ scope: "local" });
  if (error) throw erroAuth(error);
}

export function observarSessao(perfil, aoMudar, aoReceberAviso) {
  const supabase = criarClienteNavegador();
  const { data: { subscription } } = supabase.auth.onAuthStateChange((evento, sessao) => {
    if (evento === "SIGNED_OUT" || (evento === "SIGNED_IN" && sessao?.user.id !== perfil.id)) aoMudar();
  });
  const canal = supabase.channel("avisos-" + perfil.id)
    .on("postgres_changes", {
      event: "INSERT", schema: "public", table: "notificacoes", filter: "destinatario_id=eq." + perfil.id,
    }, ({ new: aviso }) => aoReceberAviso(aviso))
    .subscribe();
  return () => {
    subscription.unsubscribe();
    supabase.removeChannel(canal);
  };
}
