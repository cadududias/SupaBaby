// Como cada tipo de evento da agenda (docs/05-rotas.md, GET /api/criancas/[id]/agenda) aparece para os pais.
import { CATEGORIAS } from "@/components/ui/Categoria";

/** Ícone, rótulo e cor (classe sb-categoria--*) de cada `tipo` da visão linha_do_tempo. */
export const TIPOS = {
  alimentacao: { plural: "Alimentações", rotulo: "Alimentação", icone: "alimentacao", cor: "alimentacao" },
  sono: { plural: "Sonos", rotulo: "Sono", icone: "sono", cor: "sono" },
  fralda: { plural: "Trocas de fralda", rotulo: "Troca de fralda", icone: "fralda", cor: "higiene" },
  humor_atividades: { plural: "Humor e atividades", rotulo: "Humor e atividades", icone: "humor", cor: "humor" },
  necessidade: { plural: "Necessidades", rotulo: "Necessidade", icone: "necessidades", cor: "outros" },
  ocorrencia: { plural: "Ocorrências", rotulo: "Ocorrência", icone: "alerta", cor: "ocorrencia" },
};

const SITUACOES = ["pendente", "atendida", "nao_executada", "suspensa"];

/**
 * O `resumo` de uma necessidade vem como "categoria · descrição · situação · justificativa"
 * (partes vazias somem). Separa as partes para a tela mostrar ícone da categoria e pílula.
 */
export function lerNecessidade(resumo) {
  const itens = String(resumo ?? "").split(" · ");
  const categoria = CATEGORIAS[itens[0]] ? itens.shift() : null;
  const posSituacao = itens.findIndex((p) => SITUACOES.includes(p));
  const situacao = posSituacao >= 0 ? itens[posSituacao] : null;
  const descricao = (posSituacao >= 0 ? itens.slice(0, posSituacao) : itens).join(" · ");
  const justificativa = posSituacao >= 0 ? itens.slice(posSituacao + 1).join(" · ") : "";
  return { categoria, descricao, situacao, justificativa };
}

/** "mordida · Mordida leve no braço" vira { tipo: "Mordida", descricao: "Mordida leve no braço" }. */
export function lerOcorrencia(resumo) {
  const [tipo = "", ...resto] = String(resumo ?? "").split(" · ");
  return { tipo: tipo ? tipo[0].toUpperCase() + tipo.slice(1) : "Ocorrência", descricao: resto.join(" · ") };
}

export const chaveEvento = (e) => `${e.tipo}-${e.registro_id}`;
