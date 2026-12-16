import { validarNecessidade } from "../regras.js";
import { exigir, texto } from "./entrada.js";

export function caminhoValido(path, criancaId, tipo) {
  const pasta = `criancas/${criancaId}/${tipo}/`;
  return typeof path === "string" && path.startsWith(pasta) &&
    /^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(path.slice(pasta.length));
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
