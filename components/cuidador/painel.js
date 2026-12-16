import { agora } from "@/lib/exemplos/api";
import { ANTECEDENCIA_ALERTA_MIN, ms } from "@/lib/exemplos/tempo";

export { buscarPainelCuidador as carregarPainel } from "@/lib/exemplos/api";

/**
 * Como a necessidade aparece agora: "atrasada", "proxima" (dentro da antecedência), "pendente", "suspensa"
 * (criança ausente: não alerta), "atendida" ou "nao_executada". `ausencias` são as da criança.
 */
export function estadoAgora(n, ausencias, relogio = agora()) {
  if (n.situacao !== "pendente") return n.situacao;
  // A API já calcula a suspensão na previsão. Também não alertar durante uma ausência atual.
  if (ausenteAgora(ausencias, relogio)) return "pendente";
  const restante = ms(n.previsto_para) - ms(relogio);
  if (restante < 0) return "atrasada";
  if (restante <= ANTECEDENCIA_ALERTA_MIN * 60000) return "proxima";
  return "pendente";
}

/** A criança está ausente neste instante (RF22)? */
export const ausenteAgora = (ausencias, relogio = agora()) =>
  ausencias.some(a => ms(a.inicio) <= ms(relogio) && ms(relogio) < ms(a.fim));

const GRUPO = { atrasada: 0, proxima: 1, pendente: 2, suspensa: 3, atendida: 4, nao_executada: 4 };

/**
 * Lista da tela Agora: atrasadas no topo, depois as próximas, as pendentes e as suspensas; dentro de cada grupo,
 * por horário. As já registradas ficam à parte (a tela Agora as separa por estado).
 */
export function ordenarAgora(itens) {
  return [...itens].sort((a, b) => GRUPO[a.estado] - GRUPO[b.estado] || ms(a.necessidade.previsto_para) - ms(b.necessidade.previsto_para) || a.necessidade.id - b.necessidade.id);
}

/** Junta as necessidades de todas as crianças já com o estado de agora. */
export function listarItens(painel, relogio = agora()) {
  return painel.flatMap(({ crianca, necessidades, ausencias }) =>
    necessidades.map((necessidade) => ({ crianca, necessidade, estado: estadoAgora(necessidade, ausencias, relogio) })),
  );
}

/** O relógio avança mesmo quando não chega nenhum aviso. */
export const AGORA_ATUALIZA_MS = 20000;
