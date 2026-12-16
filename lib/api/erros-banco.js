import { falha } from "./respostas.js";

export function traduzirErroBanco(erro, { conflito, regra } = {}) {
  switch (erro.code) {
    case "23505": if (conflito) return falha(conflito); break;
    case "23514": if (regra) return falha(regra); break;
    case "42501": return falha("ACESSO_NEGADO");
    case "P0002":
    case "23503": return falha("NAO_ENCONTRADO");
    case "22003":
    case "22P02":
    case "22007":
    case "22008": return falha("DADOS_INVALIDOS");
  }
  // Não registrar details, corpo da requisição ou valores das linhas.
  console.error("Erro do banco", erro.code, erro.hint);
  return falha("ERRO_INTERNO");
}

// A rota captura a resposta de erro e interrompe a sequência de consultas.
export async function consultar(consulta, opcoes) {
  const { data, error } = await consulta;
  if (error) throw traduzirErroBanco(error, opcoes);
  return data;
}

export async function buscarUm(consulta, ausente = "NAO_ENCONTRADO") {
  const linha = await consultar(consulta.maybeSingle());
  if (!linha) throw falha(ausente);
  return linha;
}

export async function contar(consulta) {
  const { count, error } = await consulta;
  if (error) throw traduzirErroBanco(error);
  if (!Number.isSafeInteger(count)) throw falha("ERRO_INTERNO");
  return count;
}

// Cria uma nova consulta por página e desempata a ordenação pela chave primária.
export async function listarPaginas(consulta) {
  const linhas = [];
  const tamanho = 500;
  for (let inicio = 0; ; inicio += tamanho) {
    const pagina = await consultar(consulta().order("id").range(inicio, inicio + tamanho - 1));
    linhas.push(...pagina);
    if (pagina.length < tamanho) return linhas;
  }
}
