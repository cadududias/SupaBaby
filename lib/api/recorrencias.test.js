import test from "node:test";
import assert from "node:assert/strict";
import { dadosSerie, horariosIgnorados } from "./recorrencias.js";

const agora = new Date("2026-12-15T09:00:00-03:00");
const serie = {
  id: 3, status: "ativa", categoria: "medicacao", medicamento: "Exemplo",
  data_inicio: "2026-12-15", dias_semana: [2, 3], horarios: ["15:00", "10:00", "10:00"],
};
const dose = (previsto_para, recorrencia_id = null) => ({ previsto_para, recorrencia_id, medicamento: " EXEMPLO " });

test("só a dose avulsa das 10h conflita, mesmo com horário repetido", () => {
  const doses = [dose("2026-12-15T13:00Z"), dose("2026-12-15T18:00Z", 3)];
  assert.deepEqual(horariosIgnorados(serie, doses, agora), ["2026-12-15T10:00:00-03:00"]);
  assert.deepEqual(horariosIgnorados({ ...serie, status: "pausada" }, doses, agora), []);
});

test("outra série conta até o sétimo dia inclusive, em ordem e respeitando o calendário", () => {
  const doses = [dose("2026-12-23T13:00Z"), dose("2026-12-22T18:00Z", 4),
    dose("2026-12-17T13:00Z"), dose("2026-12-16T13:00Z")];
  assert.deepEqual(horariosIgnorados(serie, doses, agora),
    ["2026-12-16T10:00:00-03:00", "2026-12-22T15:00:00-03:00"]);
});

test("rejeita horas, dias e intervalos inválidos", () => {
  const base = { ...serie, categoria: "sono", descricao: "Descanso" };
  for (const mudanca of [{ horarios: ["24:00"] }, { dias_semana: [0] }, { data_fim: "2026-12-14" }]) {
    assert.throws(() => dadosSerie({ turma_id: 1 }, { ...base, ...mudanca }), e => e.status === 422);
  }
});
