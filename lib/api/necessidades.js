import { validarNecessidade } from "../regras.js";
import { exigir, texto } from "./entrada.js";
import { falha } from "./respostas.js";
import { contar } from "./erros-banco.js";

// A visão exclui necessidades encerradas ou já suspensas por outra ausência.
export function contarSuspensas(supabase, criancaId, inicio, fim) {
  return contar(supabase.from("necessidades_situacao").select("id", { count: "exact", head: true })
    .eq("crianca_id", criancaId).eq("situacao", "pendente")
    .gte("previsto_para", inicio).lt("previsto_para", fim));
}

export function caminhoValido(path, criancaId, tipo) {
  const pasta = `criancas/${criancaId}/${tipo}/`;
  return typeof path === "string" && path.startsWith(pasta) &&
    /^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(path.slice(pasta.length));
}

// O caminho já foi validado por dadosComuns. A sessão precisa conseguir ler
// o objeto no bucket privado, sem baixar a receita inteira a cada gravação.
export async function conferirReceita(supabase, dados) {
  if (dados.categoria !== "medicacao") return;
  const { data, error } = await supabase.storage.from("anexos").info(dados.receita_path);
  if (data && !error) return;
  const status = Number(error?.statusCode ?? error?.status);
  if (error?.code === "NoSuchKey" || [403, 404].includes(status)) {
    throw falha("MEDICACAO_INCOMPLETA", "Receita indisponível. Anexe o arquivo novamente.");
  }
  throw falha("ERRO_INTERNO", "Não foi possível conferir a receita. Tente novamente.");
}

export function dadosComuns(crianca, dados) {
  const categoria = dados.categoria;
  const prioridade = dados.prioridade === undefined ? "normal" : dados.prioridade;
  exigir(["alimentacao", "leite_materno", "medicacao", "higiene", "sono", "outros"].includes(categoria));
  exigir(["baixa", "normal", "alta"].includes(prioridade));
  const medicacao = categoria === "medicacao";
  const comuns = {
    categoria, prioridade, descricao: texto(dados.descricao),
    medicamento: medicacao ? texto(dados.medicamento) : null,
    dose: medicacao ? texto(dados.dose) : null,
    receita_path: medicacao ? texto(dados.receita_path) : null,
  };
  const codigo = validarNecessidade(crianca.turma_id, comuns);
  exigir(!codigo, codigo);
  if (medicacao) exigir(caminhoValido(comuns.receita_path, crianca.id, "receita"));
  return comuns;
}
