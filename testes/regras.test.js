import test from "node:test";
import assert from "node:assert/strict";
import {
  podePedirCadastro, periodoValido, temHumorOuAtividade, validarNecessidade,
  validarDesfecho, ocorreNoDia, emAusencia, tipoAlerta,
} from "../lib/regras.js";

const hoje = (hora) => `2026-12-15T${hora}-03:00`;
const mamadeira = { categoria: "leite_materno", descricao: "Mamadeira" };
const serie = {
  ...mamadeira, status: "ativa", data_inicio: "2026-12-14", data_fim: "2026-12-18",
  horarios: ["10:00", "15:00"], dias_semana: [1, 2, 3, 4, 5],
};
const n = { status: "pendente", previsto_para: hoje("10:00") };
const ausencias = [{ inicio: hoje("09:00"), fim: hoje("11:00") }];

test("caso 1: podePedirCadastro após recusa", () => {
  assert.equal(podePedirCadastro("recusado"), true);
});
test("caso 2: podePedirCadastro pendente", () => {
  assert.equal(podePedirCadastro("pendente"), false);
});
test("caso 3: periodoValido com extremos iguais", () => {
  assert.equal(periodoValido(hoje("09:00"), hoje("09:00")), false);
});
test("caso 4: periodoValido atravessando a meia-noite", () => {
  assert.equal(periodoValido(hoje("23:50"), "2026-12-16T00:10-03:00"), true);
});
test("caso 5: temHumorOuAtividade só com espaços", () => {
  assert.equal(temHumorOuAtividade(null, "   "), false);
});
test("caso 6: temHumorOuAtividade com pintura", () => {
  assert.equal(temHumorOuAtividade(null, "Pintura"), true);
});
test("caso 7: validarNecessidade sem turma", () => {
  assert.equal(validarNecessidade(null, mamadeira), "SEM_TURMA");
});
test("caso 8: validarNecessidade de medicação sem receita", () => {
  assert.equal(validarNecessidade(3, {
    categoria: "medicacao", descricao: "Dose", medicamento: "Exemplo", dose: "1",
  }), "MEDICACAO_INCOMPLETA");
});
test("caso 9: validarNecessidade de mamadeira sem receita", () => {
  assert.equal(validarNecessidade(3, mamadeira), null);
});
test("caso 10: validarDesfecho com justificativa em branco", () => {
  assert.equal(validarDesfecho("pendente", "nao_executada", "  "), "JUSTIFICATIVA_OBRIGATORIA");
});
test("caso 11: validarDesfecho com justificativa", () => {
  assert.equal(validarDesfecho("pendente", "nao_executada", "Saiu antes"), null);
});
test("caso 12: validarDesfecho após atendimento", () => {
  assert.equal(validarDesfecho("atendida", "nao_executada", "Saiu antes"), "JA_REGISTRADA");
});
test("caso 13: validarDesfecho de atendimento", () => {
  assert.equal(validarDesfecho("pendente", "atendida"), null);
});
test("caso 14: ocorreNoDia sexta, último dia", () => {
  assert.equal(ocorreNoDia(serie, "2026-12-18"), true);
});
test("caso 15: ocorreNoDia segunda após o fim", () => {
  assert.equal(ocorreNoDia(serie, "2026-12-21"), false);
});
test("caso 16: ocorreNoDia com série pausada", () => {
  assert.equal(ocorreNoDia({ ...serie, status: "pausada" }, "2026-12-15"), false);
});
test("caso 17: emAusencia inclui início", () => {
  assert.equal(emAusencia(hoje("09:00"), ausencias), true);
});
test("caso 18: emAusencia exclui fim", () => {
  assert.equal(emAusencia(hoje("11:00"), ausencias), false);
});
test("caso 19: tipoAlerta antes da janela", () => {
  assert.equal(tipoAlerta(n, hoje("09:49"), [], 10), null);
});
test("caso 20: tipoAlerta no início da janela", () => {
  assert.equal(tipoAlerta(n, hoje("09:50"), [], 10), "necessidade_proxima");
});
test("caso 21: tipoAlerta no horário previsto", () => {
  assert.equal(tipoAlerta(n, hoje("10:00"), [], 10), "necessidade_proxima");
});
test("caso 22: tipoAlerta um segundo depois", () => {
  assert.equal(tipoAlerta(n, hoje("10:00:01"), [], 10), "necessidade_atrasada");
});
test("caso 23: tipoAlerta após ausência no horário previsto", () => {
  assert.equal(tipoAlerta(n, hoje("11:01"), ausencias, 10), null);
});
test("caso 24: tipoAlerta durante ausência posterior", () => {
  const posterior = [{ inicio: hoje("10:10"), fim: hoje("11:00") }];
  assert.equal(tipoAlerta(n, hoje("10:15"), posterior, 10), null);
});
test("caso 25: tipoAlerta após atendimento", () => {
  assert.equal(tipoAlerta({ ...n, status: "atendida" }, hoje("10:01"), [], 10), null);
});
