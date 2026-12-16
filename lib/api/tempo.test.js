import test from "node:test";
import assert from "node:assert/strict";
import { instanteValido, intervaloDoDia, paraInstanteSP, validarData } from "./tempo.js";

test("dia local com virada de ano e limite superior exclusivo", () => {
  assert.deepEqual(intervaloDoDia("2026-12-31"), {
    inicio: "2026-12-31T00:00:00-03:00", fim: "2027-01-01T00:00:00-03:00",
  });
  assert.equal(paraInstanteSP("2027-01-01T02:59:59Z"), "2026-12-31T23:59:59-03:00");
});

test("datas reais e instantes com fuso obrigatório", () => {
  assert.equal(validarData("2026-02-29"), false);
  assert.equal(validarData("2028-02-29"), true);
  assert.equal(instanteValido("2026-12-15T10:00"), false);
  assert.equal(instanteValido("2026-12-15T10:00-03:00"), true);
  assert.equal(instanteValido("2026-12-15T13:00:00Z"), true);
});
