import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { createClient } from "@supabase/supabase-js";

// Executa os handlers com o SDK real e transporte em memória. Nenhuma credencial ou rede.
const raiz = new URL("../../", import.meta.url);
const hooks = registerHooks({
  resolve(nome, contexto, proximo) {
    if (nome === "@/lib/supabase/admin.js") {
      return { shortCircuit: true, url: "data:text/javascript,export const criarClienteAdmin = () => globalThis.adminDeTeste" };
    }
    if (nome === "@/lib/supabase/server.js") {
      return { shortCircuit: true, url: "data:text/javascript,export const criarClienteServidor = () => globalThis.clienteDeTeste" };
    }
    if (nome.startsWith("@/")) return { shortCircuit: true, url: new URL(nome.slice(2), raiz).href };
    return proximo(nome, contexto);
  },
});
const desfecho = await import("../../app/api/necessidades/[id]/desfecho/route.js");
const necessidades = await import("../../app/api/criancas/[id]/necessidades/route.js");
const sonos = await import("../../app/api/criancas/[id]/sonos/route.js");
const sono = await import("../../app/api/sonos/[id]/route.js");
const cuidadores = await import("../../app/api/cuidadores/route.js");
const turmas = await import("../../app/api/turmas/route.js");
const recorrencias = await import("../../app/api/criancas/[id]/recorrencias/route.js");
const recorrencia = await import("../../app/api/recorrencias/[id]/route.js");
const ausencias = await import("../../app/api/criancas/[id]/ausencias/route.js");
const notificacoes = await import("../../app/api/notificacoes/route.js");
const painel = await import("../../app/api/cuidador/painel/route.js");
const coordenacao = await import("../../app/api/coordenacao/painel/route.js");
const turma = await import("../../app/api/criancas/[id]/turma/route.js");
hooks.deregister();

function simular(papel, responder, criancas = [{ id: 7, turma_id: 3 }]) {
  const cliente = createClient("http://localhost", "teste", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (url, opcoes) => {
        const { pathname, searchParams } = new URL(url);
        const tabela = pathname.split("/").at(-1);
        if (tabela === "usuarios") return Response.json([{ id: "autor", papel, status_cadastro: "aprovado" }]);
        if (tabela === "criancas" && opcoes.method === "GET") return Response.json(criancas);
        return responder(tabela, JSON.parse(opcoes.body ?? "null"), searchParams, pathname, opcoes);
      },
    },
  });
  cliente.auth.getUser = async () => ({ data: { user: { id: "autor" } } });
  globalThis.clienteDeTeste = cliente;
}

const contexto = { params: Promise.resolve({ id: "7" }) };
const pedido = dados => new Request("http://localhost/", { method: "POST", body: JSON.stringify(dados) });
const conflito = () => Response.json({ code: "23505" }, { status: 409 });
const consulta = (filtros = "") => new Request("http://localhost/" + filtros);
const contagem = n => new Response(null, { headers: { "Content-Range": "*/" + n } });

test("nome de turma duplicado retorna 409", async () => {
  simular("coordenador", conflito);
  const resposta = await turmas.POST(pedido({ nome: "Turma", faixa_etaria: "bercario_1" }));
  assert.equal(resposta.status, 409);
  assert.equal((await resposta.json()).codigo, "NOME_EM_USO");
});

test("cadastro de cuidador confere o perfil antes do Auth e desfaz o login em caso de falha", async () => {
  let criados = 0;
  let removido;
  let falhar = false;
  globalThis.adminDeTeste = {
    auth: { admin: {
      async createUser(dados) {
        assert.equal(dados.password, undefined);
        criados++;
        return { data: { user: { id: "novo" } } };
      },
      async deleteUser(id) { removido = id; return {}; },
    } },
    from() { return { insert: async () => falhar ? { error: { code: "42501" } } : {} }; },
  };
  const criar = () => cuidadores.POST(pedido({ nome: "Novo", email: "novo@example.test" }));
  simular("cuidador");
  assert.equal((await criar()).status, 403);
  assert.equal(criados, 0);
  simular("coordenador");
  const resposta = await criar();
  assert.equal(resposta.status, 201);
  assert.deepEqual(await resposta.json(), { id: "novo", nome: "Novo", status_cadastro: "aprovado", turma_ids: [] });
  assert.equal(removido, undefined);
  falhar = true;
  assert.equal((await criar()).status, 403);
  assert.equal(removido, "novo");
});

test("desfechos simultâneos traduzem o conflito do gatilho e ignoram autoria do corpo", async () => {
  let gravado;
  simular("cuidador", (tabela, dados) => {
    if (tabela === "necessidades") return Response.json([{ status: "pendente" }]);
    if (tabela === "necessidades_situacao") return Response.json([{
      situacao: "atendida", atendida_por: "autor", atendida_em: "2026-12-15T13:00:00Z",
      nao_executada_em: null, nao_executada_por: null, justificativa: null,
    }]);
    if (gravado) return conflito();
    gravado = { tabela, dados };
    return new Response(null, { status: 201 });
  });
  const respostas = await Promise.all([
    desfecho.POST(pedido({ resultado: "atendida", atendida_por: "outro" }), contexto),
    desfecho.POST(pedido({ resultado: "nao_executada", justificativa: "Saiu" }), contexto),
  ]);
  assert.deepEqual(gravado, { tabela: "atendimentos", dados: { necessidade_id: 7 } });
  assert.deepEqual(respostas.map(r => r.status), [201, 409]);
  assert.equal((await respostas[0].json()).atendida_em, "2026-12-15T10:00:00-03:00");
  assert.equal((await respostas[1].json()).codigo, "JA_REGISTRADA");
});

test("uma dose em dois fusos traduz a violação do índice em MEDICACAO_DUPLICADA", async () => {
  const instantes = new Set();
  simular("pais", (tabela, dados) => {
    if (tabela === "exemplo.pdf") return Response.json({ name: tabela });
    if (tabela === "necessidades_situacao") return Response.json({ id: 1, situacao: "pendente" });
    const instante = Date.parse(dados.previsto_para);
    if (instantes.has(instante)) return conflito();
    instantes.add(instante);
    return Response.json({ id: 1 });
  });
  const enviar = previsto_para => necessidades.POST(pedido({
    categoria: "medicacao", descricao: "Dose", medicamento: "Exemplo", dose: "1",
    receita_path: "criancas/7/receita/exemplo.pdf", previsto_para,
  }), contexto);
  assert.equal((await enviar("2026-12-15T10:00-03:00")).status, 201);
  const repetida = await enviar("2026-12-15T13:00Z");
  assert.equal(repetida.status, 409);
  assert.equal((await repetida.json()).codigo, "MEDICACAO_DUPLICADA");
});

test("sono aberto no dia anterior continua visível e outro cuidador não o encerra", async () => {
  const aberto = { id: 7, inicio: "2026-12-15T23:50-03:00", registrado_por: "outro" };
  simular("cuidador", (tabela, dados, filtros) => {
    assert.equal(tabela, "sonos");
    assert.equal(dados, null);
    assert.equal(filtros.has("inicio"), false);
    if (!filtros.has("id")) assert.equal(filtros.get("fim"), "is.null");
    return Response.json([aberto]);
  });
  const lista = await sonos.GET(new Request("http://localhost/?abertos=true"), contexto);
  assert.deepEqual(await lista.json(), [aberto]);
  const resposta = await sono.PATCH(pedido({ fim: "2026-12-16T00:10-03:00" }), contexto);
  assert.equal(resposta.status, 403);
});

const medicacao = {
  categoria: "medicacao", descricao: "Teste", medicamento: "Exemplo", dose: "1",
  receita_path: "criancas/7/receita/teste.pdf", previsto_para: "2026-12-15T13:00Z",
};
const serie = {
  ...medicacao, id: 7, crianca_id: 7, status: "ativa",
  horarios: ["10:00"], dias_semana: [2], data_inicio: "2026-12-15",
};

test("medicação avulsa, criação, edição e retomada da série exigem receita legível", async () => {
  const leituras = [];
  let gravacoes = 0;
  simular("pais", (tabela, dados, filtros, caminho) => {
    if (tabela === "recorrencias" && !dados) return Response.json([serie]);
    if (caminho.startsWith("/storage/")) {
      leituras.push(caminho);
      return Response.json({ code: "NoSuchKey", statusCode: "404", message: "Not found" }, { status: 400 });
    }
    gravacoes++;
    return Response.json({});
  });
  for (const resposta of [
    await necessidades.POST(pedido(medicacao), contexto),
    await recorrencias.POST(pedido(serie), contexto),
    await recorrencia.PATCH(pedido({ dose: "2" }), contexto),
    await recorrencia.PATCH(pedido({ status: "ativa" }), contexto),
  ]) {
    assert.equal(resposta.status, 422);
    assert.equal((await resposta.json()).codigo, "MEDICACAO_INCOMPLETA");
  }
  assert.deepEqual(leituras, Array(4).fill("/storage/v1/object/info/anexos/" + medicacao.receita_path));
  assert.equal(gravacoes, 0);
});

test("receita fora da pasta é rejeitada antes do Storage, indisponibilidade não autoriza gravação", async () => {
  const chamadas = [];
  simular("pais", tabela => {
    chamadas.push(tabela);
    return Response.json({ message: "Indisponível", statusCode: "503" }, { status: 503 });
  });
  const invalida = { ...medicacao, receita_path: "criancas/8/receita/teste.pdf" };
  assert.equal((await necessidades.POST(pedido(invalida), contexto)).status, 400);
  assert.deepEqual(chamadas, []);
  assert.equal((await necessidades.POST(pedido(medicacao), contexto)).status, 500);
  assert.deepEqual(chamadas, ["teste.pdf"]);
});

test("pausar e cancelar medicação continua possível sem acesso ao arquivo", async () => {
  simular("pais", (tabela, dados) => {
    assert.equal(tabela, "recorrencias");
    return Response.json([{ ...serie, ...dados }]);
  });
  for (const status of ["pausada", "cancelada"]) {
    const resposta = await recorrencia.PATCH(pedido({ status }), contexto);
    assert.equal(resposta.status, 200);
    assert.equal((await resposta.json()).status, status);
  }
});

test("dois encerramentos do mesmo sono preservam o primeiro fim", async () => {
  const registro = { id: 7, inicio: "2026-12-16T08:00-03:00", registrado_por: "autor", fim: null };
  simular("cuidador", (tabela, dados, filtros) => {
    if (dados) {
      assert.equal(filtros.get("fim"), "is.null");
      if (registro.fim) return Response.json([]);
      Object.assign(registro, dados);
    }
    return Response.json([registro]);
  });
  const encerrar = fim => sono.PATCH(pedido({ fim }), contexto);
  assert.equal((await encerrar("2026-12-16T09:00-03:00")).status, 200);
  assert.equal((await encerrar("2026-12-16T09:45-03:00")).status, 404);
  assert.equal(registro.fim, "2026-12-16T09:00-03:00");
});

test("a ausência criada retorna a criança da rota para a confirmação na tela", async () => {
  simular("pais", (tabela, dados, filtros) => {
    if (tabela === "necessidades_situacao") return contagem(2);
    const linha = { id: 2, ...dados };
    return Response.json(Object.fromEntries(filtros.get("select").split(",").map(k => [k, linha[k]])));
  });
  const resposta = await ausencias.POST(pedido({
    crianca_id: 8, motivo: "Teste", inicio: "2026-12-15T10:00Z", fim: "2026-12-16T10:00Z",
  }), contexto);
  assert.equal(resposta.status, 201);
  const ausencia = await resposta.json();
  assert.equal(ausencia.crianca_id, 7);
  assert.equal(ausencia.suspensas, 2);
});

test("o aviso usa a data do fato e respeita ocorrência invisível por RLS", async () => {
  const ocorrida_em = "2026-12-17T02:55Z";
  const aviso = { tipo: "ocorrencia", criada_em: "2026-12-17T03:05Z" };
  simular("pais", (tabela, dados, filtros) => {
    assert.equal(filtros.get("destinatario_id"), "eq.autor");
    assert.match(filtros.get("select"), /ocorrencias\(ocorrida_em\)/);
    return Response.json([{ ...aviso, ocorrencias: { ocorrida_em } }, { ...aviso, ocorrencias: null }]);
  });
  assert.deepEqual(await (await notificacoes.GET(consulta())).json(), [{ ...aviso, ocorrida_em }, { ...aviso, ocorrida_em: null }]);
});

test("prévia de ausência conta todo o intervalo [início, fim) em uma só consulta", async () => {
  const inicio = "2027-01-01T08:00:00-03:00", fim = "2027-02-02T18:00:00-03:00";
  const previa = (ate = fim) => ausencias.GET(consulta("?" + new URLSearchParams({ previa: true, inicio, fim: ate })), contexto);
  const chamadas = [];
  simular("pais", (tabela, dados, filtros, caminho, opcoes) => {
    chamadas.push(tabela);
    assert.equal(opcoes.method, "HEAD");
    assert.equal(opcoes.headers.get("prefer"), "count=exact");
    assert.equal(filtros.get("crianca_id"), "eq.7");
    assert.equal(filtros.get("situacao"), "eq.pendente");
    assert.deepEqual(filtros.getAll("previsto_para"), ["gte." + inicio, "lt." + fim]);
    return contagem(1250);
  });
  assert.deepEqual(await (await previa()).json(), { suspensas: 1250 });
  assert.equal((await previa(inicio)).status, 422);
  assert.equal((await previa("invalido")).status, 400);
  assert.deepEqual(chamadas, ["necessidades_situacao"]);
  simular("cuidador", () => Response.json([]));
  assert.equal((await previa()).status, 403);
  simular("pais", () => Response.json([]), []);
  assert.equal((await previa()).status, 404);
});

test("contagem indisponível não impede o aviso nem informa zero suspensões", async () => {
  simular("pais", (tabela, dados) => tabela === "necessidades_situacao"
    ? new Response(null) : Response.json({ id: 1, ...dados }));
  const resposta = await ausencias.POST(pedido({
    motivo: "Teste", inicio: "2026-12-15T10:00Z", fim: "2026-12-16T10:00Z",
  }), contexto);
  assert.equal(resposta.status, 201);
  assert.equal((await resposta.json()).suspensas, null);
});

test("a barra conta só avisos não lidos da sessão, sem filtrar a criança exibida", async () => {
  for (const papel of ["pais", "cuidador"]) {
    simular(papel, (tabela, dados, filtros, caminho, opcoes) => {
      assert.equal(tabela, "notificacoes");
      assert.equal(opcoes.method, "HEAD");
      assert.equal(filtros.get("destinatario_id"), "eq.autor");
      assert.equal(filtros.get("lida_em"), "is.null");
      assert.equal(filtros.has("crianca_id"), false);
      return contagem(3);
    });
    assert.deepEqual(await (await notificacoes.GET(consulta("?resumo=true"))).json(), { naoLidos: 3 });
  }
});

test("uma enturmação concorrente não sobrescreve a turma já atribuída", async () => {
  let atual = null;
  simular("coordenador", (tabela, dados, filtros) => {
    assert.equal(tabela, "criancas");
    assert.equal(filtros.get("id"), "eq.7");
    assert.equal(filtros.get("turma_id"), "is.null");
    if (atual !== null) return Response.json([]);
    atual = dados.turma_id;
    return Response.json([{ id: 7, turma_id: atual }]);
  });
  const enturmar = turma_id => turma.PATCH(pedido({ turma_id }), contexto);
  const respostas = await Promise.all([enturmar(3), enturmar(4)]);
  assert.deepEqual(respostas.map(r => r.status).sort(), [200, 404]);
  assert.equal((await respostas.find(r => r.ok).json()).turma_id, atual);
});

test("painel da coordenação conta por dia de São Paulo, pagina e exclui ausentes agora", async t => {
  const agora = "2026-12-17T02:55:00.000Z";
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse(agora) });
  const inicio = "2026-12-16T00:00:00-03:00";
  const consultas = [];
  simular("coordenador", (tabela, dados, filtros) => {
    consultas.push(tabela);
    if (tabela === "pedidos_cadastro") {
      assert.equal(filtros.get("status"), "eq.pendente");
      return contagem(2);
    }
    if (tabela === "criancas_sem_turma") return contagem(3);
    if (tabela === "ocorrencias") {
      assert.deepEqual(filtros.getAll("ocorrida_em"), ["gte." + inicio, "lt.2026-12-17T00:00:00-03:00"]);
      return contagem(4);
    }
    if (tabela === "ausencias") {
      assert.equal(filtros.get("inicio"), "lte." + agora);
      assert.equal(filtros.get("fim"), "gt." + agora);
      return Response.json([{ crianca_id: 7 }]);
    }
    assert.equal(tabela, "necessidades_situacao");
    assert.equal(filtros.get("situacao"), "eq.pendente");
    assert.deepEqual(filtros.getAll("previsto_para"), ["gte." + inicio, "lt." + agora]);
    assert.equal(filtros.get("limit"), "500");
    return Response.json(filtros.get("offset") === "0"
      ? Array(500).fill({ crianca_id: 8 }) : [{ crianca_id: 7 }, { crianca_id: 8 }]);
  });
  assert.deepEqual(await (await coordenacao.GET(consulta())).json(),
    { pedidos: 2, semTurma: 3, ocorrencias: 4, atrasadas: 501 });
  assert.equal(consultas.length, 6);
  consultas.length = 0;
  assert.deepEqual(await (await coordenacao.GET(consulta("?contadores=true"))).json(), { pedidos: 2, semTurma: 3 });
  assert.deepEqual(consultas.sort(), ["criancas_sem_turma", "pedidos_cadastro"]);
  for (const papel of ["pais", "cuidador"]) {
    simular(papel, () => Response.json([]));
    assert.equal((await coordenacao.GET(consulta())).status, 403);
  }
});

test("painel é exclusivo do cuidador e mantém turma vazia sem dados de outras crianças", async () => {
  simular("pais", () => Response.json([]));
  assert.equal((await painel.GET()).status, 403);
  simular("cuidador", () => Response.json([]), []);
  assert.deepEqual(await (await painel.GET()).json(), []);
});

test("painel inclui atraso de ontem e aviso de amanhã só na janela do agendador", async t => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-17T00:05-03:00") });
  const linha = (id, previsto_para, situacao = "pendente") => ({ id, crianca_id: 7, previsto_para, situacao });
  const linhas = [
    linha(1, "2026-12-16T12:04-03:00"), linha(2, "2026-12-16T12:05-03:00"),
    linha(3, "2026-12-16T23:55-03:00"), linha(4, "2026-12-16T23:56-03:00", "suspensa"),
    linha(5, "2026-12-16T23:57-03:00", "atendida"), linha(6, "2026-12-17T10:00-03:00", "suspensa"),
    linha(7, "2026-12-18T00:05-03:00"), linha(8, "2026-12-18T00:06-03:00"),
  ];
  const consultas = [];
  simular("cuidador", (tabela, dados, filtros) => {
    consultas.push(tabela);
    if (tabela === "ausencias") return Response.json([]);
    const [de, ate] = filtros.getAll("previsto_para").map(f => Date.parse(f.slice(4)));
    return Response.json(linhas.filter(n => Date.parse(n.previsto_para) >= de && Date.parse(n.previsto_para) <= ate));
  }, Array.from({ length: 20 }, (_, i) => ({ id: i + 1 })));
  async function ids() {
    const dados = await (await painel.GET()).json();
    return dados.find(p => p.crianca.id === 7).necessidades.map(n => n.id);
  }
  assert.deepEqual(await ids(), [2, 3, 6]);
  assert.deepEqual(consultas.sort(), ["ausencias", "necessidades_situacao"]);
  t.mock.timers.setTime(Date.parse("2026-12-17T23:50-03:00"));
  assert.deepEqual(await ids(), [6, 7]);
});

test("duas tentativas de iniciar o sono devolvem um registro e um conflito", async () => {
  let aberto = false;
  simular("cuidador", (tabela, dados) => {
    assert.equal(tabela, "sonos");
    assert.equal(dados.crianca_id, 7);
    if (aberto && dados.fim == null) return conflito();
    aberto = true;
    return Response.json({ id: 8, ...dados });
  });
  const inicio = "2026-12-16T10:00:00-03:00";
  const iniciar = () => sonos.POST(pedido({ inicio }), contexto);
  const respostas = await Promise.all([iniciar(), iniciar()]);
  assert.deepEqual(respostas.map(r => r.status).sort(), [201, 409]);
  assert.equal((await respostas.find(r => r.status === 409).json()).codigo, "SONO_EM_ABERTO");
  const passado = await sonos.POST(pedido({ inicio, fim: "2026-12-16T11:00:00-03:00" }), contexto);
  assert.equal(passado.status, 201);
});

test("avisos antigos continuam acessíveis ao chegar uma notificação entre páginas", async () => {
  const lista = Array.from({ length: 1001 }, (_, i) => ({
    id: 1001 - i, criada_em: "2026-12-16T10:00:00Z", lida_em: i === 1000 ? null : "2026-12-16T11:00:00Z",
  }));
  simular("pais", (tabela, dados, filtros) => {
    assert.equal(tabela, "notificacoes");
    assert.equal(filtros.get("destinatario_id"), "eq.autor");
    assert.equal(filtros.get("order"), "criada_em.desc,id.desc");
    const antes = filtros.has("or") ? Number(filtros.get("or").match(/id\.lt\.(\d+)/)[1]) : Infinity;
    const pagina = lista.filter(a => a.id < antes).slice(0, Number(filtros.get("limit")));
    if (antes === Infinity) lista.unshift({ ...lista[0], id: 1002 });
    return Response.json(pagina);
  });
  const avisos = await (await notificacoes.GET(consulta())).json();
  assert.equal(avisos.length, 1001);
  assert.equal(new Set(avisos.map(a => a.id)).size, 1001);
  assert.equal(avisos.at(-1).lida_em, null);
});

test("páginas de avisos usam o instante exato e o id para desempatar sem perder registros", async () => {
  const criada_em = "2026-12-16T13:00:00.123456+00:00";
  const lista = Array.from({ length: 51 }, (_, i) => ({ id: 51 - i, criada_em }));
  simular("cuidador", (tabela, dados, filtros) => {
    assert.equal(filtros.get("limit"), "50");
    assert.equal(filtros.get("destinatario_id"), "eq.autor");
    if (!filtros.has("or")) return Response.json(lista.slice(0, 50), { headers: { "Content-Range": "0-49/51" } });
    assert.equal(filtros.get("or"), `(criada_em.lt.${criada_em},and(criada_em.eq.${criada_em},id.lt.2))`);
    return Response.json(lista.slice(50));
  });
  const primeira = await (await notificacoes.GET(consulta("?pagina=true"))).json();
  assert.equal(primeira.avisos.length, 50);
  assert.deepEqual(primeira.proxima, { antes: criada_em, id: 2 });
  const segunda = await (await notificacoes.GET(consulta("?pagina=true&" + new URLSearchParams(primeira.proxima)))).json();
  assert.deepEqual(segunda, { avisos: [lista[50]], proxima: null });
  for (const query of ["id=1", "antes=invalido&id=5", "antes=2026-12-16T10:00Z&id=0"]) {
    assert.equal((await notificacoes.GET(consulta("?pagina=true&" + query))).status, 400);
  }
});

test("um limite do banco menor que a página mantém o cursor para os avisos restantes", async () => {
  const criada_em = "2026-12-16T13:00:00Z";
  simular("pais", () => Response.json([{ id: 9, criada_em }], { headers: { "Content-Range": "0-0/2" } }));
  const pagina = await (await notificacoes.GET(consulta("?pagina=true"))).json();
  assert.deepEqual(pagina.proxima, { antes: criada_em, id: 9 });
});
