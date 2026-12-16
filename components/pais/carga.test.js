import test from "node:test";
import assert from "node:assert/strict";
import { criarCarga, estadoInicial } from "./carga.js";

function simularTela() {
  let estado = estadoInicial("lista");
  const definir = (novo) => { estado = typeof novo === "function" ? novo(estado) : novo; };
  const leituras = [];
  function carregar() {
    const pedido = Promise.withResolvers();
    leituras.push(pedido);
    return pedido.promise;
  }
  return {
    carga: criarCarga("lista", carregar, definir),
    outra: criarCarga("outra", carregar, definir),
    ler: () => estado,
    leituras,
  };
}

test("tentar de novo mantém a lista e aceita a marcação de leitura durante a consulta", async () => {
  const { carga, ler, leituras } = simularTela();
  const inicio = carga.iniciar();
  leituras[0].resolve({ avisos: [{ id: 1, lido: false }] });
  await inicio;
  const falha = carga.recarregar({ silencioso: true });
  leituras[1].reject(new Error("Sem conexão"));
  await falha;
  assert.match(ler().erro.message, /Sem conexão/);

  const tentativa = carga.recarregar();
  assert.equal(ler().dados.avisos.length, 1);
  carga.definir((d) => ({ avisos: d.avisos.map((a) => ({ ...a, lido: true })) }));
  leituras[2].resolve({ avisos: [{ id: 1, lido: false }] });
  await Promise.resolve();
  assert.equal(ler().dados.avisos[0].lido, true);
  leituras[3].resolve({ avisos: [{ id: 1, lido: true }, { id: 2, lido: false }] });
  await tentativa;
  assert.equal(ler().dados.avisos.length, 2);
  assert.equal(ler().erro, null);
  assert.equal(ler().carregando, false);
});

test("uma série criada antes da primeira leitura aparece de imediato e a lista é reconciliada", async () => {
  const { carga, ler, leituras } = simularTela();
  const inicio = carga.iniciar();
  carga.definir((lista) => [...lista, "nova"], []);
  assert.deepEqual(ler().dados, ["nova"]);
  const atual = carga.recarregar({ silencioso: true });
  leituras[1].resolve(["anterior", "nova"]);
  await atual;
  leituras[0].resolve(["anterior"]);
  await inicio;
  assert.deepEqual(ler().dados, ["anterior", "nova"]);
  assert.equal(leituras.length, 2);
});

test("uma falha anterior à pausa não sobrepõe a série nem duplica a recarga explícita", async () => {
  const { carga, ler, leituras } = simularTela();
  const inicio = carga.iniciar();
  leituras[0].resolve(["ativa"]);
  await inicio;
  const antiga = carga.recarregar({ silencioso: true });
  carga.definir(["pausada"]);
  const recente = carga.recarregar({ silencioso: true });
  leituras[1].reject(new Error("Falha antiga"));
  await antiga;
  assert.deepEqual(ler().dados, ["pausada"]);
  assert.equal(ler().erro, null);
  assert.equal(leituras.length, 3);
  leituras[2].resolve(["pausada", "nova série"]);
  await recente;
  assert.deepEqual(ler().dados, ["pausada", "nova série"]);
});

test("trocar de criança descarta os dados, as leituras e as gravações da chave anterior", async () => {
  const { carga, outra, ler, leituras } = simularTela();
  const inicio = carga.iniciar();
  leituras[0].resolve(["Ana"]);
  await inicio;
  const antiga = carga.recarregar();
  carga.cancelar();
  const atual = outra.iniciar();
  assert.equal(ler().dados, null);
  leituras[2].resolve(["Bia"]);
  await atual;
  carga.definir(["Ana"]);
  leituras[1].resolve(["Ana"]);
  await antiga;
  assert.deepEqual(ler().dados, ["Bia"]);
  assert.equal(leituras.length, 3);
});

test("rede lenta publica cada resposta e agrupa timers e avisos sem sobrepor leituras", async () => {
  const { carga, ler, leituras } = simularTela();
  const inicio = carga.iniciar();
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 3; j++) carga.recarregar({ silencioso: true, automatica: true });
    assert.equal(leituras.length, i + 1);
    leituras[i].resolve(i);
    await Promise.resolve();
    assert.equal(ler().dados, i);
    assert.equal(ler().carregando, false);
    assert.equal(leituras.length, i + 2);
  }
  leituras[5].resolve(5);
  await inicio;
  assert.equal(ler().dados, 5);
});

test("sair da tela cancela a atualização automática enfileirada", async () => {
  const { carga, ler, leituras } = simularTela();
  const inicio = carga.iniciar();
  carga.recarregar({ silencioso: true, automatica: true });
  carga.cancelar();
  leituras[0].resolve("antiga");
  await inicio;
  assert.equal(leituras.length, 1);
  assert.equal(ler().dados, null);
});
