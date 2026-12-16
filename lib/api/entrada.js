import { falha } from "./respostas.js";

export function exigir(condicao, codigo = "DADOS_INVALIDOS") {
  if (!condicao) throw falha(codigo);
}

export async function corpo(request) {
  const dados = await request.json().catch(() => null);
  exigir(dados && typeof dados === "object" && !Array.isArray(dados));
  return dados;
}

export function texto(valor, obrigatorio = false) {
  exigir(valor == null || typeof valor === "string");
  const limpo = valor?.trim() || null;
  exigir(!obrigatorio || limpo);
  return limpo;
}

export function numeroId(valor) {
  exigir(typeof valor === "string" && /^\d+$/.test(valor));
  const id = Number(valor);
  exigir(Number.isSafeInteger(id) && id > 0);
  return id;
}
