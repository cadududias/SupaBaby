// Mesmas assinaturas da seção 4.5 de docs/06-tasks.md. O cookie de sessão vai só para a própria origem.
import { ErroApi, erroApi } from "./erro.js";
import { diaSP } from "./tempo.js";

export { ErroApi };
export { isoLocalSP } from "./tempo.js";
export const agora = () => new Date();

async function requisitar(caminho, method = "GET", dados, { arquivo = false, signal } = {}) {
  const opcoes = { method, credentials: "same-origin", cache: "no-store" };
  if (signal) opcoes.signal = signal;
  if (dados instanceof FormData) opcoes.body = dados;
  else if (dados !== undefined) {
    opcoes.headers = { "Content-Type": "application/json" };
    opcoes.body = JSON.stringify(dados);
  }
  let resposta;
  try {
    resposta = await fetch("/api/" + caminho, opcoes);
  } catch {
    signal?.throwIfAborted();
    throw erroApi("ERRO_INTERNO", "Não foi possível conectar. Confira sua conexão e tente de novo.");
  }
  if (resposta.ok && arquivo) return resposta.blob();
  const resultado = await resposta.json().catch(() => { throw erroApi("ERRO_INTERNO"); });
  if (!resposta.ok) {
    if (typeof resultado?.codigo !== "string" || typeof resultado.mensagem !== "string") throw erroApi("ERRO_INTERNO");
    throw new ErroApi(resposta.status, resultado.codigo, resultado.mensagem);
  }
  return resultado;
}

function filtros(campos) {
  const parametros = new URLSearchParams();
  for (const [chave, valor] of Object.entries(campos)) {
    if (valor != null && valor !== false) parametros.set(chave, valor);
  }
  return parametros.size ? "?" + parametros.toString() : "";
}

const crianca = (id, rota) => `criancas/${encodeURIComponent(id)}/${rota}`;

export const buscarMe = () => requisitar("me");
export const pedirCadastro = dados => requisitar("pedidos-cadastro", "POST", dados);
export const listarPedidosCadastro = ({ status = "pendente" } = {}) =>
  requisitar("pedidos-cadastro" + filtros({ status }));
export const decidirPedidoCadastro = (id, dados) => requisitar(`pedidos-cadastro/${id}`, "PATCH", dados);
export const listarTurmas = () => requisitar("turmas");
export const criarTurma = dados => requisitar("turmas", "POST", dados);
export const listarCuidadores = () => requisitar("cuidadores");
export const criarCuidador = dados => requisitar("cuidadores", "POST", dados);
export const atribuirTurma = (id, turmaId) => requisitar(`cuidadores/${id}/turmas/${turmaId}`, "PUT");

export const listarCriancas = ({ turma_id, sem_turma } = {}) => requisitar("criancas" + filtros({ turma_id, sem_turma }));
export const buscarPainelCuidador = () => requisitar("cuidador/painel");
export const buscarPainelCoordenacao = (contadores = false) => requisitar("coordenacao/painel" + filtros({ contadores }));
export const cadastrarCrianca = dados => requisitar("criancas", "POST", dados);
export const enturmarCrianca = (id, dados) => requisitar(crianca(id, "turma"), "PATCH", dados);
export const buscarFichaSaude = id => requisitar(crianca(id, "saude"));
export const salvarFichaSaude = (id, ficha) => requisitar(crianca(id, "saude"), "PUT", ficha);
export const registrarAlimentacao = (id, dados) => requisitar(crianca(id, "alimentacoes"), "POST", dados);
export const registrarSono = (id, dados) => requisitar(crianca(id, "sonos"), "POST", dados);
export const listarSonosAbertos = id => requisitar(crianca(id, "sonos?abertos=true"));
export const encerrarSono = (id, dados) => requisitar(`sonos/${id}`, "PATCH", dados);
export const registrarFralda = (id, dados) => requisitar(crianca(id, "fraldas"), "POST", dados);
export const registrarHumorAtividades = (id, dados) => requisitar(crianca(id, "humor-atividades"), "POST", dados);
export const buscarAgenda = (id, data = diaSP(agora())) => requisitar(crianca(id, "agenda") + filtros({ data }));
export const listarNecessidades = (id, data = diaSP(agora())) => requisitar(crianca(id, "necessidades") + filtros({ data }));
export const enviarNecessidade = (id, dados) => requisitar(crianca(id, "necessidades"), "POST", dados);
export const registrarDesfecho = (id, dados) => requisitar(`necessidades/${id}/desfecho`, "POST", dados);
export const listarRecorrencias = id => requisitar(crianca(id, "recorrencias"));
export const criarRecorrencia = (id, dados) => requisitar(crianca(id, "recorrencias"), "POST", dados);
export const alterarRecorrencia = (id, dados) => requisitar(`recorrencias/${id}`, "PATCH", dados);

export async function enviarAnexo(id, { arquivo, tipo, signal }) {
  if (!arquivo || arquivo.size > 5 * 1024 * 1024 || !["application/pdf", "image/jpeg", "image/png"].includes(arquivo.type)) {
    throw erroApi("ARQUIVO_INVALIDO");
  }
  const form = new FormData();
  form.set("arquivo", arquivo);
  form.set("tipo", tipo);
  return requisitar(crianca(id, "anexos"), "POST", form, { signal });
}

export const baixarAnexo = (id, { tipo, registro_id }) =>
  requisitar(crianca(id, "anexos") + filtros({ tipo, registro_id }), "GET", undefined, { arquivo: true });
export const registrarOcorrencia = (id, dados) => requisitar(crianca(id, "ocorrencias"), "POST", dados);
export const listarAusencias = id => requisitar(crianca(id, "ausencias"));
export const preverAusencia = (id, inicio, fim) =>
  requisitar(crianca(id, "ausencias") + filtros({ previa: true, inicio, fim }));
export const avisarAusencia = (id, dados) => requisitar(crianca(id, "ausencias"), "POST", dados);
export const listarNotificacoes = (opcoes = {}) => requisitar("notificacoes" + filtros(opcoes));
export const resumoNotificacoes = () => requisitar("notificacoes?resumo=true");
export const marcarNotificacaoLida = id => requisitar(`notificacoes/${id}`, "PATCH", { lida: true });
