import test from "node:test";
import assert from "node:assert/strict";
import * as api from "./api.js";
import { diaSP, isoLocalSP } from "./tempo.js";
import { destinoDe } from "../../components/acesso/destino.js";

test("contrato HTTP das telas com cookie da mesma origem e sem cache", async t => {
  const chamadas = [];
  t.mock.method(globalThis, "fetch", async (url, opcoes) => {
    assert.equal(opcoes.credentials, "same-origin");
    assert.equal(opcoes.cache, "no-store");
    chamadas.push([url, opcoes]);
    return Response.json(null);
  });
  const arquivo = new File(["%PDF-"], "receita.pdf", { type: "application/pdf" });
  const dia = "2026-12-15";
  const casos = [
    ["buscarMe", "GET me"],
    ["pedirCadastro", "POST pedidos-cadastro", {}],
    ["listarPedidosCadastro", "GET pedidos-cadastro?status=pendente"],
    ["decidirPedidoCadastro", "PATCH pedidos-cadastro/1", 1, { aprovar: false }],
    ["listarTurmas", "GET turmas"],
    ["criarTurma", "POST turmas", {}],
    ["listarCuidadores", "GET cuidadores"],
    ["criarCuidador", "POST cuidadores", {}],
    ["atribuirTurma", "PUT cuidadores/abc/turmas/2", "abc", 2],
    ["listarCriancas", "GET criancas?sem_turma=true", { sem_turma: true }],
    ["buscarPainelCuidador", "GET cuidador/painel"],
    ["buscarPainelCoordenacao", "GET coordenacao/painel"],
    ["buscarPainelCoordenacao", "GET coordenacao/painel?contadores=true", true],
    ["cadastrarCrianca", "POST criancas", {}],
    ["enturmarCrianca", "PATCH criancas/1/turma", 1, { turma_id: 2 }],
    ["buscarFichaSaude", "GET criancas/1/saude", 1],
    ["salvarFichaSaude", "PUT criancas/1/saude", 1, {}],
    ["registrarAlimentacao", "POST criancas/1/alimentacoes", 1, {}],
    ["registrarSono", "POST criancas/1/sonos", 1, {}],
    ["listarSonosAbertos", "GET criancas/1/sonos?abertos=true", 1],
    ["encerrarSono", "PATCH sonos/2", 2, {}],
    ["registrarFralda", "POST criancas/1/fraldas", 1, {}],
    ["registrarHumorAtividades", "POST criancas/1/humor-atividades", 1, {}],
    ["buscarAgenda", "GET criancas/1/agenda?data=" + dia, 1, dia],
    ["listarNecessidades", "GET criancas/1/necessidades?data=" + dia, 1, dia],
    ["enviarNecessidade", "POST criancas/1/necessidades", 1, {}],
    ["registrarDesfecho", "POST necessidades/2/desfecho", 2, { resultado: "atendida" }],
    ["listarRecorrencias", "GET criancas/1/recorrencias", 1],
    ["criarRecorrencia", "POST criancas/1/recorrencias", 1, {}],
    ["alterarRecorrencia", "PATCH recorrencias/2", 2, { status: "pausada" }],
    ["enviarAnexo", "POST criancas/1/anexos", 1, { tipo: "receita", arquivo }],
    ["baixarAnexo", "GET criancas/1/anexos?tipo=receita&registro_id=2", 1, { tipo: "receita", registro_id: 2 }],
    ["registrarOcorrencia", "POST criancas/1/ocorrencias", 1, {}],
    ["listarAusencias", "GET criancas/1/ausencias", 1],
    ["preverAusencia", "GET criancas/1/ausencias?previa=true&inicio=2027-01-01T08%3A00-03%3A00&fim=2027-02-02T18%3A00-03%3A00",
      1, "2027-01-01T08:00-03:00", "2027-02-02T18:00-03:00"],
    ["avisarAusencia", "POST criancas/1/ausencias", 1, {}],
    ["listarNotificacoes", "GET notificacoes"],
    ["resumoNotificacoes", "GET notificacoes?resumo=true"],
    ["marcarNotificacaoLida", "PATCH notificacoes/2", 2],
  ];
  for (const [nome, esperado, ...args] of casos) {
    const resposta = await api[nome](...args);
    const [url, opcoes] = chamadas.at(-1);
    assert.equal(opcoes.method + " " + url, esperado.replace(" ", " /api/"), nome);
    if (nome === "enviarAnexo") {
      assert.equal(opcoes.body.get("arquivo").name, arquivo.name);
      assert.equal(opcoes.body.get("tipo"), "receita");
      assert.equal(opcoes.headers, undefined);
    } else if (nome === "baixarAnexo") {
      assert(resposta instanceof Blob);
    } else if (opcoes.method !== "GET" && nome !== "atribuirTurma") {
      assert.deepEqual(JSON.parse(opcoes.body), nome === "marcarNotificacaoLida" ? { lida: true } : args.at(-1));
    }
  }
  assert.equal(chamadas.length, casos.length);
});

test("cancelar o envio de uma receita interrompe a requisição do arquivo", async t => {
  const controle = new AbortController();
  const arquivo = new File(["%PDF-"], "receita.pdf", { type: "application/pdf" });
  const requisicao = t.mock.method(globalThis, "fetch", async (url, { signal }) =>
    new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason), { once: true })));
  const envio = api.enviarAnexo(1, { arquivo, tipo: "receita", signal: controle.signal });
  assert.equal(requisicao.mock.calls[0].arguments[1].signal, controle.signal);
  controle.abort();
  await assert.rejects(envio, { name: "AbortError" });
});

test("propaga o conflito de desfecho com o código e a mensagem da API", async t => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ codigo: "JA_REGISTRADA", mensagem: "Atualize a agenda." }, { status: 409 }));
  await assert.rejects(api.registrarDesfecho(2, { resultado: "atendida" }),
    { name: "ErroApi", codigo: "JA_REGISTRADA", status: 409, mensagem: "Atualize a agenda." });
});

test("destino após login depende apenas do perfil da API", () => {
  assert.equal(destinoDe(null), "/pedir-cadastro");
  for (const status_cadastro of ["recusado", "pendente"]) {
    assert.equal(destinoDe({ status_cadastro, papel: "pais" }), "/aguardando");
  }
  for (const [papel, pagina] of Object.entries({ pais: "/pais/hoje", coordenador: "/coordenacao", cuidador: "/cuidador/agora" })) {
    assert.equal(destinoDe({ papel, status_cadastro: "aprovado" }), pagina);
  }
});

test("o relógio exibe o dia de São Paulo e envia o horário com fuso", () => {
  assert.equal(diaSP("2026-12-16T02:59:59Z"), "2026-12-15");
  assert.equal(isoLocalSP("2026-12-16T10:00"), "2026-12-16T10:00:00-03:00");
});
