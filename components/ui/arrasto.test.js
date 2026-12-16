import test from "node:test";
import assert from "node:assert/strict";
import { eventosDeFimDoArrasto } from "./arrasto.js";

function iniciar() {
  const acoes = [];
  const arrasto = { current: { id: 1, x0: 0, f0: 0, t0: performance.now() - 1000 } };
  const eventos = eventosDeFimDoArrasto({
    arrasto, espaco: () => 200,
    confirmar: () => acoes.push("confirmar"),
    voltar: () => acoes.push("voltar"),
  });
  return { acoes, eventos };
}

for (const evento of ["onPointerCancel", "onLostPointerCapture"]) {
  test(`${evento} aos 90% descarta o arraste, mesmo se vier uma soltura depois`, () => {
    const { acoes, eventos } = iniciar();
    const posicao = { pointerId: 1, clientX: 180 };
    eventos[evento]({ ...posicao, type: evento.slice(2).toLowerCase() });
    eventos.onPointerUp({ ...posicao, type: "pointerup" });
    assert.deepEqual(acoes, ["voltar"]);
  });
}

test("só o ponteiro original pode confirmar, uma única vez", () => {
  const { acoes, eventos } = iniciar();
  const soltar = pointerId => eventos.onPointerUp({ type: "pointerup", pointerId, clientX: 180 });
  soltar(2);
  assert.deepEqual(acoes, []);
  soltar(1);
  soltar(1);
  assert.deepEqual(acoes, ["confirmar"]);
});
