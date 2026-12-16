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
hooks.deregister();

function simular(papel, responder) {
  const cliente = createClient("http://localhost", "teste", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (url, opcoes) => {
        const { pathname, searchParams } = new URL(url);
        const tabela = pathname.split("/").at(-1);
        if (tabela === "usuarios") return Response.json([{ id: "autor", papel, status_cadastro: "aprovado" }]);
        if (tabela === "criancas") return Response.json([{ id: 7, turma_id: 3 }]);
        return responder(tabela, JSON.parse(opcoes.body ?? "null"), searchParams);
      },
    },
  });
  cliente.auth.getUser = async () => ({ data: { user: { id: "autor" } } });
  globalThis.clienteDeTeste = cliente;
}

const contexto = { params: Promise.resolve({ id: "7" }) };
const pedido = dados => new Request("http://localhost/", { method: "POST", body: JSON.stringify(dados) });
const conflito = () => Response.json({ code: "23505" }, { status: 409 });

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
