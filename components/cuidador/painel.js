// Dados do dia da turma do cuidador: crianças, necessidades de hoje e ausências, e como cada necessidade aparece no alerta (RF20, RF22).
import { agora, listarAusencias, listarCriancas, listarNecessidades } from "@/lib/exemplos/api";
import { ANTECEDENCIA_ALERTA_MIN, diaSP, emAusencia, ms, tipoAlerta } from "@/lib/exemplos/regras-exemplo";

/** Crianças da turma (a API já limita ao vínculo do cuidador), cada uma com as necessidades de hoje e as ausências. */
export async function carregarPainel() {
  const criancas = await listarCriancas();
  const hoje = diaSP(agora());
  return Promise.all(
    criancas.map(async (crianca) => {
      const [necessidades, ausencias] = await Promise.all([listarNecessidades(crianca.id, hoje), listarAusencias(crianca.id)]);
      return { crianca, necessidades, ausencias };
    }),
  );
}

/**
 * Como a necessidade aparece agora: "atrasada", "proxima" (dentro da antecedência), "pendente", "suspensa"
 * (criança ausente: não alerta), "atendida" ou "nao_executada". `ausencias` são as da criança.
 */
export function estadoAgora(n, ausencias, relogio = agora()) {
  if (n.situacao !== "pendente") return n.situacao;
  const alerta = tipoAlerta(n, relogio, ausencias, ANTECEDENCIA_ALERTA_MIN);
  if (alerta === "necessidade_atrasada") return "atrasada";
  if (alerta === "necessidade_proxima") return "proxima";
  return "pendente";
}

/** A criança está ausente neste instante (RF22)? */
export const ausenteAgora = (ausencias, relogio = agora()) => emAusencia(relogio, ausencias);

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

/** De quanto em quanto tempo a tela Agora recalcula atrasos e reconsulta a lista (no T21 vira o Realtime). */
export const AGORA_ATUALIZA_MS = 20000;
