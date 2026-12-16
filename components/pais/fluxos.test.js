import test from "node:test";
import assert from "node:assert/strict";
import { criancaSelecionada } from "./selecao.js";
import { avisoRecorrencia, AVISO_HORARIOS_IGNORADOS } from "./recorrencia.js";

test("somente a ausência do parâmetro permite escolher a primeira criança", () => {
  const lista = [{ id: 1 }, { id: 2 }];
  assert.equal(criancaSelecionada(lista, null), lista[0]);
  assert.equal(criancaSelecionada(lista, "2"), lista[1]);
  assert.equal(criancaSelecionada(lista, 2), lista[1]);
  assert.equal(criancaSelecionada([], null), null);
  for (const valor of ["42", "", "0", "1e0", "-1", "1.0", "invalido", "9007199254740992"]) {
    assert.equal(criancaSelecionada(lista, valor), null, valor);
  }
});

test("criar, editar ou retomar medicação mostra os horários ignorados sem confirmar doses", () => {
  const ignorados = ["2026-12-17T10:00:00-03:00"];
  for (const acao of ["criada", "atualizada", "retomada"]) {
    const serie = { status: "ativa", horarios_ignorados: ignorados };
    assert.deepEqual(avisoRecorrencia(serie, acao), {
      mensagem: `Repetição ${acao}. ${AVISO_HORARIOS_IGNORADOS}`, ignorados,
    });
    assert.doesNotMatch(avisoRecorrencia({ status: "ativa" }, acao).mensagem, /outra dose/);
  }
});
