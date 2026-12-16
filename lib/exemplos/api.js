// Fase 1: dados de exemplo. No T21 o corpo de cada função vira fetch('/api/...') com a mesma assinatura.
//
// Uma função async por rota do contrato (docs/05-rotas.md), com os nomes da tabela 4.5 do docs/06-tasks.md.
// Cada uma devolve o JSON de sucesso do contrato ou lança ErroApi(status, codigo, mensagem) (4.4).
// Aplica as mesmas regras: o que cada perfil vê, medicação sem receita, criança sem turma, justificativa
// obrigatória e resultado registrado uma só vez. Espera de 200 a 400 ms e mudanças só em memória.
import { agora, db, existeMedicacaoNoInstante, gerarNecessidades, HOJE, horariosIgnorados } from "./dados.js";
import { ErroApi, erroApi } from "./erro.js";
import {
  diaSP, emAusencia, horaSP, isoLocalSP, isoSP, normaliza, periodoValido, podePedirCadastro, regraValida,
  temHumorOuAtividade, validarDesfecho, validarNecessidade,
} from "./regras-exemplo.js";
import { emailAtual, usuarioAtual } from "./sessao.js";

export { ErroApi, HOJE, isoLocalSP };
/** Relógio de exemplo (começa às 13:05 de hoje). As telas usam este `agora()` em vez de new Date(); no T21 vira () => new Date(). */
export { agora };

// ---------- Infraestrutura ----------
const esperar = () => new Promise((ok) => setTimeout(ok, 200 + Math.random() * 200));
const copia = (valor) => (valor === undefined ? valor : structuredClone(valor));
/** Roda a regra depois da espera e devolve uma cópia, como o JSON de uma resposta. */
async function rota(corpo) {
  await esperar();
  return copia(corpo());
}

function sessao(papeis, { mensagemNegado } = {}) {
  const u = usuarioAtual();
  if (!u) throw erroApi(emailAtual() ? "ACESSO_NEGADO" : "SEM_SESSAO"); // sem perfil ainda: só pedirCadastro e buscarMe
  if (u.status_cadastro === "pendente") throw erroApi("CADASTRO_PENDENTE");
  if (u.status_cadastro === "recusado") throw erroApi("CADASTRO_RECUSADO");
  if (papeis && !papeis.includes(u.papel)) throw erroApi("ACESSO_NEGADO", mensagemNegado);
  return u;
}

const vazio = (t) => String(t ?? "").trim() === "";
// Instantes precisam de fuso (Z ou ±HH:MM), como no contrato. Para um datetime-local, use isoLocalSP().
const dataValida = (v) => typeof v === "string" && /(Z|[+-]\d{2}:?\d{2})$/.test(v) && !Number.isNaN(Date.parse(v));
const diaValido = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v + "T12:00:00Z").toISOString().slice(0, 10) === v;
const dados400 = () => erroApi("DADOS_INVALIDOS");
const turmasDoCuidador = (id) => db.cuidadores_turmas.filter((c) => c.cuidador_id === id).map((c) => c.turma_id);

function podeVer(u, crianca) {
  if (u.papel === "coordenador") return true;
  if (u.papel === "pais") return db.responsaveis.some((r) => r.crianca_id === crianca.id && r.usuario_id === u.id);
  return crianca.turma_id != null && turmasDoCuidador(u.id).includes(crianca.turma_id);
}

/** Criança dentro do vínculo do usuário, ou 404 (fora do vínculo é igual a inexistente). */
function criancaVisivel(u, id, codigo = "NAO_ENCONTRADO") {
  const c = db.criancas.find((x) => x.id === Number(id));
  if (!c || !podeVer(u, c)) throw erroApi(codigo);
  return c;
}

function notificar(destinatarios, campos) {
  for (const destinatario_id of destinatarios) {
    db.notificacoes.unshift({
      id: db.seq.notificacao++, destinatario_id, pedido_cadastro_id: null, crianca_id: null, ocorrencia_id: null,
      necessidade_id: null, criada_em: isoSP(agora()), lida_em: null, ...campos,
    });
  }
}
const coordenadores = () => db.usuarios.filter((u) => u.papel === "coordenador").map((u) => u.id);

const AUSENCIAS = (criancaId) => db.ausencias.filter((a) => a.crianca_id === criancaId);

/** Linha da visão necessidades_situacao. */
function linhaNecessidade(n) {
  const suspensa = n.status === "pendente" && emAusencia(n.previsto_para, AUSENCIAS(n.crianca_id));
  const at = db.atendimentos[n.id];
  const ne = db.nao_execucoes[n.id];
  return {
    ...n,
    situacao: suspensa ? "suspensa" : n.status,
    atendida_por: at?.atendida_por ?? null,
    atendida_em: at?.atendida_em ?? null,
    nao_executada_por: ne?.registrada_por ?? null,
    nao_executada_em: ne?.registrada_em ?? null,
    justificativa: ne?.justificativa ?? null,
  };
}

const CATEGORIAS = ["alimentacao", "leite_materno", "medicacao", "higiene", "sono", "outros"];
const PRIORIDADES = ["baixa", "normal", "alta"];
const FAIXAS = ["bercario_1", "bercario_2", "maternal_1"];
const HUMORES = ["feliz", "tranquilo", "choroso", "irritado", "sonolento"];
const SANGUE = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const SITUACAO_PARA_STATUS = { atendida: "atendida", nao_executada: "nao_executada" };

// ---------- Acesso, turmas e crianças (RF01 a RF06) ----------

/** GET /api/me */
export const buscarMe = () =>
  rota(() => {
    const u = usuarioAtual();
    if (!u) {
      if (emailAtual()) return null; // sessão sem perfil
      throw erroApi("SEM_SESSAO");
    }
    return { id: u.id, nome: u.nome, papel: u.papel, status_cadastro: u.status_cadastro };
  });

/** POST /api/pedidos-cadastro */
export const pedirCadastro = ({ nome, telefone } = {}) =>
  rota(() => {
    let u = usuarioAtual();
    const email = emailAtual();
    if (!u && !email) throw erroApi("SEM_SESSAO");
    if (u && !podePedirCadastro(u.papel === "pais" ? u.status_cadastro : "aprovado")) throw erroApi("CADASTRO_JA_PEDIDO");
    if (vazio(nome)) throw dados400();
    if (!u) {
      // Pessoa nova, sem perfil: o pedido_cadastro do banco cria o perfil "pais" pendente.
      u = {
        id: `f0000000-0000-4000-8000-${String(200 + db.usuarios.length).padStart(12, "0")}`, nome: String(nome).trim(),
        email, telefone: null, papel: "pais", status_cadastro: "recusado",
      };
      db.usuarios.push(u);
    }
    const pedido = { id: db.seq.pedido++, usuario_id: u.id, pedido_em: isoSP(agora()), status: "pendente" };
    db.pedidos_cadastro.push(pedido);
    u.status_cadastro = "pendente";
    u.nome = String(nome).trim();
    if (!vazio(telefone)) u.telefone = String(telefone).trim();
    notificar(coordenadores(), { tipo: "pedido_cadastro", pedido_cadastro_id: pedido.id });
    return { id: pedido.id, status: "pendente" };
  });

/** GET /api/pedidos-cadastro?status=pendente */
export const listarPedidosCadastro = ({ status } = {}) =>
  rota(() => {
    sessao(["coordenador"]);
    return db.pedidos_cadastro
      .filter((p) => !status || p.status === status)
      .map((p) => {
        const dono = db.usuarios.find((u) => u.id === p.usuario_id);
        return { id: p.id, usuario_id: p.usuario_id, nome: dono.nome, telefone: dono.telefone, pedido_em: p.pedido_em, status: p.status };
      })
      .sort((a, b) => Date.parse(a.pedido_em) - Date.parse(b.pedido_em));
  });

/** PATCH /api/pedidos-cadastro/[id] */
export const decidirPedidoCadastro = (id, { aprovar } = {}) =>
  rota(() => {
    sessao(["coordenador"]);
    if (typeof aprovar !== "boolean") throw dados400();
    const pedido = db.pedidos_cadastro.find((p) => p.id === Number(id));
    if (!pedido || pedido.status !== "pendente") throw erroApi("NAO_ENCONTRADO");
    pedido.status = aprovar ? "aprovado" : "recusado";
    db.usuarios.find((u) => u.id === pedido.usuario_id).status_cadastro = pedido.status;
    for (const n of db.notificacoes) {
      if (n.tipo === "pedido_cadastro" && n.pedido_cadastro_id === pedido.id && !n.lida_em) n.lida_em = isoSP(agora());
    }
    return { id: pedido.id, status: pedido.status };
  });

/** GET /api/turmas */
export const listarTurmas = () =>
  rota(() => {
    const u = sessao(["coordenador", "cuidador"]);
    const minhas = u.papel === "cuidador" ? turmasDoCuidador(u.id) : null;
    return db.turmas.filter((t) => !minhas || minhas.includes(t.id));
  });

/** POST /api/turmas */
export const criarTurma = ({ nome, faixa_etaria } = {}) =>
  rota(() => {
    sessao(["coordenador"]);
    if (vazio(nome) || !FAIXAS.includes(faixa_etaria)) throw dados400();
    if (db.turmas.some((t) => normaliza(t.nome) === normaliza(nome))) throw erroApi("NOME_EM_USO");
    const turma = { id: db.seq.turma++, nome: String(nome).trim(), faixa_etaria };
    db.turmas.push(turma);
    return turma;
  });

/** GET /api/cuidadores */
export const listarCuidadores = () =>
  rota(() => {
    sessao(["coordenador"]);
    return db.usuarios
      .filter((u) => u.papel === "cuidador")
      .map((u) => ({ id: u.id, nome: u.nome, telefone: u.telefone, turma_ids: turmasDoCuidador(u.id) }));
  });

/** POST /api/cuidadores */
export const criarCuidador = ({ nome, email, telefone } = {}) =>
  rota(() => {
    sessao(["coordenador"]);
    const mail = String(email ?? "").trim().toLowerCase();
    if (vazio(nome) || !/^\S+@\S+\.\S+$/.test(mail)) throw dados400();
    if (db.usuarios.some((u) => u.email === mail)) throw erroApi("EMAIL_EM_USO");
    const id = `f0000000-0000-4000-8000-${String(100 + db.usuarios.length).padStart(12, "0")}`;
    db.usuarios.push({ id, nome: String(nome).trim(), email: mail, telefone: vazio(telefone) ? null : String(telefone).trim(), papel: "cuidador", status_cadastro: "aprovado" });
    return { id, nome: String(nome).trim(), status_cadastro: "aprovado", turma_ids: [] };
  });

/** PUT /api/cuidadores/[id]/turmas/[turmaId] */
export const atribuirTurma = (cuidadorId, turmaId) =>
  rota(() => {
    sessao(["coordenador"]);
    const cuidador = db.usuarios.find((u) => u.id === cuidadorId && u.papel === "cuidador");
    const turma = db.turmas.find((t) => t.id === Number(turmaId));
    if (!cuidador || !turma) throw erroApi("NAO_ENCONTRADO");
    if (!db.cuidadores_turmas.some((c) => c.cuidador_id === cuidador.id && c.turma_id === turma.id)) {
      db.cuidadores_turmas.push({ cuidador_id: cuidador.id, turma_id: turma.id });
    }
    return { cuidador_id: cuidador.id, turma_id: turma.id };
  });

/** GET /api/criancas?turma_id=3 ou ?sem_turma=true */
export const listarCriancas = ({ turma_id, sem_turma } = {}) =>
  rota(() => {
    const u = sessao();
    const querSemTurma = sem_turma === true || sem_turma === "true";
    if (turma_id != null && querSemTurma) throw erroApi("FILTROS_INCOMPATIVEIS");
    if (querSemTurma && u.papel !== "coordenador") throw erroApi("ACESSO_NEGADO");
    return db.criancas
      .filter((c) => podeVer(u, c))
      .filter((c) => (turma_id == null ? true : c.turma_id === Number(turma_id)))
      .filter((c) => (querSemTurma ? c.turma_id == null : true))
      .map((c) => ({ id: c.id, nome: c.nome, data_nascimento: c.data_nascimento, turma_id: c.turma_id }));
  });

/** POST /api/criancas */
export const cadastrarCrianca = ({ nome, data_nascimento } = {}) =>
  rota(() => {
    const u = sessao(["pais"]);
    if (vazio(nome) || !diaValido(data_nascimento) || data_nascimento > HOJE) throw dados400();
    const crianca = {
      id: db.seq.crianca++, nome: String(nome).trim(), data_nascimento, turma_id: null, enturmada_em: null,
      cadastrada_por: u.id, cadastrada_em: isoSP(agora()),
    };
    db.criancas.push(crianca);
    db.responsaveis.push({ crianca_id: crianca.id, usuario_id: u.id });
    notificar(coordenadores(), { tipo: "crianca_cadastrada", crianca_id: crianca.id });
    return { id: crianca.id, nome: crianca.nome, data_nascimento, turma_id: null };
  });

/** PATCH /api/criancas/[id]/turma */
export const enturmarCrianca = (id, { turma_id } = {}) =>
  rota(() => {
    sessao(["coordenador"]);
    const crianca = db.criancas.find((c) => c.id === Number(id));
    const turma = db.turmas.find((t) => t.id === Number(turma_id));
    if (!crianca || !turma) throw erroApi("NAO_ENCONTRADO");
    crianca.turma_id = turma.id;
    crianca.enturmada_em = isoSP(agora());
    return { id: crianca.id, turma_id: turma.id, enturmada_em: crianca.enturmada_em };
  });

/** GET /api/criancas/[id]/saude */
export const buscarFichaSaude = (id) =>
  rota(() => {
    const u = sessao();
    const c = criancaVisivel(u, id);
    return db.fichas_saude[c.id] ?? null;
  });

/** PUT /api/criancas/[id]/saude */
export const salvarFichaSaude = (id, ficha = {}) =>
  rota(() => {
    const u = sessao(["pais"]);
    const c = criancaVisivel(u, id);
    const campos = ["alergias", "restricoes_alimentares", "condicoes_saude", "tipo_sanguineo", "plano_saude", "pediatra_nome", "pediatra_telefone"];
    const nova = {};
    for (const campo of campos) nova[campo] = vazio(ficha[campo]) ? null : String(ficha[campo]).trim();
    if (nova.tipo_sanguineo && !SANGUE.includes(nova.tipo_sanguineo)) throw dados400();
    db.fichas_saude[c.id] = nova;
    return nova;
  });

// ---------- Rotina e agenda (RF07 a RF11) ----------
function registro(u, c, campos, tabela, chave) {
  const novo = { id: db.seq[chave]++, crianca_id: c.id, ...campos, registrado_por: u.id, registrado_em: isoSP(agora()) };
  db[tabela].push(novo);
  return novo;
}

/** POST /api/criancas/[id]/alimentacoes */
export const registrarAlimentacao = (id, { horario, oferecido, aceitacao, mamadeira_ml } = {}) =>
  rota(() => {
    const u = sessao(["cuidador"]);
    const c = criancaVisivel(u, id);
    const ml = mamadeira_ml == null || mamadeira_ml === "" ? null : Number(mamadeira_ml);
    if (!dataValida(horario) || vazio(oferecido) || !["tudo", "metade", "recusou"].includes(aceitacao)) throw dados400();
    if (ml != null && (!Number.isInteger(ml) || ml <= 0)) throw dados400();
    return registro(u, c, { horario: isoSP(horario), oferecido: String(oferecido).trim(), aceitacao, mamadeira_ml: ml }, "alimentacoes", "alimentacao");
  });

/** POST /api/criancas/[id]/sonos */
export const registrarSono = (id, { inicio, fim = null, qualidade = null } = {}) =>
  rota(() => {
    const u = sessao(["cuidador"]);
    const c = criancaVisivel(u, id);
    if (!dataValida(inicio) || (qualidade && !["boa", "regular", "ruim"].includes(qualidade))) throw dados400();
    if (fim && (!dataValida(fim) || !periodoValido(inicio, fim))) throw erroApi("PERIODO_INVALIDO");
    return registro(u, c, { inicio: isoSP(inicio), fim: fim ? isoSP(fim) : null, qualidade: qualidade || null }, "sonos", "sono");
  });

/** GET /api/criancas/[id]/sonos?abertos=true (inclui os iniciados em dias anteriores) */
export const listarSonosAbertos = (id) =>
  rota(() => {
    const u = sessao(["cuidador"]);
    const c = criancaVisivel(u, id);
    return db.sonos.filter((s) => s.crianca_id === c.id && s.fim == null).sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio));
  });

/** PATCH /api/sonos/[id]: só o autor encerra. */
export const encerrarSono = (sonoId, { fim, qualidade = null } = {}) =>
  rota(() => {
    const u = sessao(["cuidador"]);
    const sono = db.sonos.find((s) => s.id === Number(sonoId));
    const crianca = sono && db.criancas.find((c) => c.id === sono.crianca_id);
    if (!sono || !podeVer(u, crianca)) throw erroApi("NAO_ENCONTRADO");
    if (sono.registrado_por !== u.id) throw erroApi("ACESSO_NEGADO");
    if (sono.fim != null) throw erroApi("NAO_ENCONTRADO");
    if (!dataValida(fim)) throw dados400();
    if (!periodoValido(sono.inicio, fim)) throw erroApi("PERIODO_INVALIDO");
    if (qualidade && !["boa", "regular", "ruim"].includes(qualidade)) throw dados400();
    sono.fim = isoSP(fim);
    sono.qualidade = qualidade || sono.qualidade;
    return sono;
  });

/** POST /api/criancas/[id]/fraldas */
export const registrarFralda = (id, { horario, tipo, consistencia = null } = {}) =>
  rota(() => {
    const u = sessao(["cuidador"]);
    const c = criancaVisivel(u, id);
    if (!dataValida(horario) || !["xixi", "coco"].includes(tipo)) throw dados400();
    return registro(u, c, { horario: isoSP(horario), tipo, consistencia: vazio(consistencia) ? null : String(consistencia).trim() }, "fraldas", "fralda");
  });

/** POST /api/criancas/[id]/humor-atividades */
export const registrarHumorAtividades = (id, { horario, humor = null, atividades = null } = {}) =>
  rota(() => {
    const u = sessao(["cuidador"]);
    const c = criancaVisivel(u, id);
    if (!dataValida(horario) || (humor && !HUMORES.includes(humor))) throw dados400();
    if (!temHumorOuAtividade(humor, atividades)) throw erroApi("HUMOR_OU_ATIVIDADE");
    return registro(u, c, { horario: isoSP(horario), humor: humor || null, atividades: vazio(atividades) ? null : String(atividades).trim() }, "humor_atividades", "humor");
  });

/** GET /api/criancas/[id]/agenda?data=AAAA-MM-DD: eventos da linha_do_tempo por momento crescente. */
export const buscarAgenda = (id, data = HOJE) =>
  rota(() => {
    const u = sessao();
    const c = criancaVisivel(u, id);
    if (!diaValido(data)) throw dados400();
    const junta = (...partes) => partes.filter((p) => p != null && p !== "").join(" · ");
    const eventos = [
      ...db.alimentacoes.filter((x) => x.crianca_id === c.id).map((x) => ({
        momento: x.horario, tipo: "alimentacao", registro_id: x.id,
        resumo: junta(x.oferecido, `aceitou: ${x.aceitacao}`, x.mamadeira_ml && `${x.mamadeira_ml} ml`),
      })),
      ...db.sonos.filter((x) => x.crianca_id === c.id).map((x) => ({
        momento: x.inicio, tipo: "sono", registro_id: x.id,
        resumo: junta(x.fim && `até ${horaSP(x.fim)}`, x.qualidade && `qualidade: ${x.qualidade}`),
      })),
      ...db.fraldas.filter((x) => x.crianca_id === c.id).map((x) => ({
        momento: x.horario, tipo: "fralda", registro_id: x.id, resumo: junta(x.tipo, x.consistencia),
      })),
      ...db.humor_atividades.filter((x) => x.crianca_id === c.id).map((x) => ({
        momento: x.horario, tipo: "humor_atividades", registro_id: x.id, resumo: junta(x.humor && `humor: ${x.humor}`, x.atividades),
      })),
      ...db.necessidades.filter((x) => x.crianca_id === c.id).map(linhaNecessidade).map((x) => ({
        momento: x.previsto_para, tipo: "necessidade", registro_id: x.id, resumo: junta(x.categoria, x.descricao, x.situacao, x.justificativa),
      })),
      ...db.ocorrencias.filter((x) => x.crianca_id === c.id).map((x) => ({
        momento: x.ocorrida_em, tipo: "ocorrencia", registro_id: x.id, resumo: junta(x.tipo, x.descricao),
      })),
    ];
    return eventos
      .filter((e) => diaSP(e.momento) === data)
      .sort((a, b) => Date.parse(a.momento) - Date.parse(b.momento))
      .map((e) => ({ crianca_id: c.id, dia: data, ...e }));
  });

// ---------- Necessidades, saúde e avisos (RF12 a RF22) ----------

/** GET /api/criancas/[id]/necessidades?data=AAAA-MM-DD: lista de necessidades_situacao por horário. */
export const listarNecessidades = (id, data = HOJE) =>
  rota(() => {
    const u = sessao();
    const c = criancaVisivel(u, id);
    if (!diaValido(data)) throw dados400();
    return db.necessidades
      .filter((n) => n.crianca_id === c.id && diaSP(n.previsto_para) === data)
      .map(linhaNecessidade)
      .sort((a, b) => Date.parse(a.previsto_para) - Date.parse(b.previsto_para));
  });

function lerDadosComuns(dados) {
  const categoria = dados.categoria;
  const prioridade = dados.prioridade ?? "normal";
  if (!CATEGORIAS.includes(categoria) || !PRIORIDADES.includes(prioridade)) throw dados400();
  return {
    categoria, prioridade,
    descricao: String(dados.descricao ?? "").trim(),
    medicamento: categoria === "medicacao" ? String(dados.medicamento ?? "").trim() : null,
    dose: categoria === "medicacao" ? String(dados.dose ?? "").trim() : null,
    receita_path: categoria === "medicacao" ? String(dados.receita_path ?? "").trim() : null,
  };
}

/** POST /api/criancas/[id]/necessidades */
export const enviarNecessidade = (id, dados = {}) =>
  rota(() => {
    const u = sessao(["pais"]);
    const c = criancaVisivel(u, id);
    const comuns = lerDadosComuns(dados);
    if (!dataValida(dados.previsto_para)) throw dados400();
    const codigo = validarNecessidade(c.turma_id, comuns);
    if (codigo) throw erroApi(codigo);
    const instante = isoSP(dados.previsto_para);
    if (comuns.categoria === "medicacao" && existeMedicacaoNoInstante(c.id, comuns.medicamento, instante)) throw erroApi("MEDICACAO_DUPLICADA");
    const nova = {
      id: db.seq.necessidade++, crianca_id: c.id, criada_por: u.id, ...comuns, previsto_para: instante,
      status: "pendente", recorrencia_id: null, criada_em: isoSP(agora()),
    };
    db.necessidades.push(nova);
    return linhaNecessidade(nova);
  });

/** POST /api/necessidades/[id]/desfecho: um resultado só por horário. */
export const registrarDesfecho = (necessidadeId, { resultado, justificativa } = {}) =>
  rota(() => {
    const u = sessao(["cuidador"], { mensagemNegado: "Apenas cuidadores aprovados podem registrar o resultado." });
    const n = db.necessidades.find((x) => x.id === Number(necessidadeId));
    const crianca = n && db.criancas.find((c) => c.id === n.crianca_id);
    if (!n || !podeVer(u, crianca)) throw erroApi("NECESSIDADE_NAO_ENCONTRADA");
    const codigo = validarDesfecho(n.status, resultado, justificativa);
    if (codigo) throw erroApi(codigo);
    const quando = isoSP(agora());
    n.status = SITUACAO_PARA_STATUS[resultado];
    if (resultado === "atendida") db.atendimentos[n.id] = { atendida_por: u.id, atendida_em: quando };
    else db.nao_execucoes[n.id] = { registrada_por: u.id, registrada_em: quando, justificativa: String(justificativa).trim() };
    const l = linhaNecessidade(n);
    return {
      necessidade_id: n.id, situacao: l.situacao, atendida_por: l.atendida_por, atendida_em: l.atendida_em,
      nao_executada_por: l.nao_executada_por, nao_executada_em: l.nao_executada_em, justificativa: l.justificativa,
    };
  });

const comIgnorados = (s) => ({ ...s, horarios_ignorados: horariosIgnorados(s) });

/** GET /api/criancas/[id]/recorrencias */
export const listarRecorrencias = (id) =>
  rota(() => {
    const u = sessao();
    const c = criancaVisivel(u, id);
    return db.recorrencias.filter((s) => s.crianca_id === c.id).map(comIgnorados);
  });

/** POST /api/criancas/[id]/recorrencias */
export const criarRecorrencia = (id, dados = {}) =>
  rota(() => {
    const u = sessao(["pais"]);
    const c = criancaVisivel(u, id);
    const comuns = lerDadosComuns(dados);
    const codigo = validarNecessidade(c.turma_id, comuns);
    if (codigo) throw erroApi(codigo);
    const serie = {
      id: db.seq.recorrencia++, crianca_id: c.id, criada_por: u.id, status: "ativa", ...comuns,
      horarios: [...(dados.horarios ?? [])], dias_semana: [...(dados.dias_semana ?? [])], data_inicio: dados.data_inicio, data_fim: dados.data_fim ?? null,
    };
    if (!regraValida(serie)) throw erroApi("REGRA_INVALIDA");
    db.recorrencias.push(serie);
    gerarNecessidades(serie);
    return comIgnorados(serie);
  });

/** PATCH /api/recorrencias/[id]: campos alterados ou { status } (ativa, pausada, cancelada). */
export const alterarRecorrencia = (recorrenciaId, mudancas = {}) =>
  rota(() => {
    const u = sessao(["pais"]);
    const serie = db.recorrencias.find((s) => s.id === Number(recorrenciaId));
    if (!serie) throw erroApi("NAO_ENCONTRADO");
    const crianca = criancaVisivel(u, serie.crianca_id);
    if (serie.status === "cancelada") throw erroApi("RECORRENCIA_CANCELADA");
    if (mudancas.status && !["ativa", "pausada", "cancelada"].includes(mudancas.status)) throw dados400();
    const permitidos = ["descricao", "prioridade", "horarios", "dias_semana", "data_inicio", "data_fim", "status", "medicamento", "dose", "receita_path"];
    const nova = { ...serie };
    for (const campo of permitidos) if (campo in mudancas) nova[campo] = Array.isArray(mudancas[campo]) ? [...mudancas[campo]] : mudancas[campo];
    if (!PRIORIDADES.includes(nova.prioridade)) throw dados400();
    if (!regraValida(nova)) throw erroApi("REGRA_INVALIDA");
    const codigo = validarNecessidade(crianca.turma_id, nova);
    if (codigo) throw erroApi(codigo);
    // Editar, pausar ou cancelar remove as pendências futuras da série e preserva o histórico.
    const limite = agora().getTime();
    db.necessidades = db.necessidades.filter(
      (n) => !(n.recorrencia_id === serie.id && n.status === "pendente" && Date.parse(n.previsto_para) > limite),
    );
    Object.assign(serie, nova);
    if (serie.status === "ativa") gerarNecessidades(serie);
    return comIgnorados(serie);
  });

const TIPOS_ANEXO = ["receita", "atestado"];
const TIPOS_ARQUIVO = ["application/pdf", "image/jpeg", "image/png"];

/** POST /api/criancas/[id]/anexos: o arquivo não sai da aba, só o caminho é guardado. */
export const enviarAnexo = (id, { arquivo, tipo } = {}) =>
  rota(() => {
    const u = sessao(["pais"]);
    const c = criancaVisivel(u, id);
    if (!TIPOS_ANEXO.includes(tipo)) throw dados400();
    const nome = String(arquivo?.name ?? "").trim();
    const ehTipoValido = TIPOS_ARQUIVO.includes(arquivo?.type) || /\.(pdf|jpe?g|png)$/i.test(nome);
    if (!nome || !ehTipoValido || (arquivo.size ?? 0) > 5 * 1024 * 1024) throw erroApi("ARQUIVO_INVALIDO");
    const path = `criancas/${c.id}/${tipo}/${db.seq.anexo++}-${nome.replace(/[^\w.-]+/g, "-")}`;
    db.anexos.push({ path, crianca_id: c.id, tipo });
    return { path };
  });

/** GET /api/criancas/[id]/anexos?tipo=receita&registro_id=42 (devolve o caminho; o arquivo real vem do Storage no T21). */
export const baixarAnexo = (id, { tipo, registro_id } = {}) =>
  rota(() => {
    const u = sessao();
    const c = criancaVisivel(u, id);
    let path = null;
    if (tipo === "receita") path = db.necessidades.find((n) => n.id === Number(registro_id) && n.crianca_id === c.id)?.receita_path;
    else if (tipo === "atestado") path = db.ausencias.find((a) => a.id === Number(registro_id) && a.crianca_id === c.id)?.atestado_path;
    else throw dados400();
    if (!path) throw erroApi("NAO_ENCONTRADO");
    return { path, nome: path.split("/").pop() };
  });

/** POST /api/criancas/[id]/ocorrencias: avisa os responsáveis na hora (RF21). */
export const registrarOcorrencia = (id, { tipo, descricao = null, ocorrida_em } = {}) =>
  rota(() => {
    const u = sessao(["cuidador"]);
    const c = criancaVisivel(u, id);
    if (vazio(tipo) || (ocorrida_em && !dataValida(ocorrida_em))) throw dados400();
    const ocorrencia = {
      id: db.seq.ocorrencia++, crianca_id: c.id, registrada_por: u.id, tipo: String(tipo).trim().toLowerCase(),
      descricao: vazio(descricao) ? null : String(descricao).trim(), ocorrida_em: isoSP(ocorrida_em || agora()),
    };
    db.ocorrencias.push(ocorrencia);
    notificar(db.responsaveis.filter((r) => r.crianca_id === c.id).map((r) => r.usuario_id), {
      tipo: "ocorrencia", ocorrencia_id: ocorrencia.id, crianca_id: c.id,
    });
    return { id: ocorrencia.id, crianca_id: c.id, tipo: ocorrencia.tipo, descricao: ocorrencia.descricao, ocorrida_em: ocorrencia.ocorrida_em };
  });

/** GET /api/criancas/[id]/ausencias */
export const listarAusencias = (id) =>
  rota(() => {
    const u = sessao();
    const c = criancaVisivel(u, id);
    return AUSENCIAS(c.id).map(({ id: aid, inicio, fim, motivo, atestado_path }) => ({ id: aid, inicio, fim, motivo, atestado_path }));
  });

/** POST /api/criancas/[id]/ausencias: as necessidades dentro do período passam a "suspensa". */
export const avisarAusencia = (id, { motivo, inicio, fim, atestado_path = null } = {}) =>
  rota(() => {
    const u = sessao(["pais"]);
    const c = criancaVisivel(u, id);
    if (vazio(motivo) || !dataValida(inicio) || !dataValida(fim)) throw dados400();
    if (!periodoValido(inicio, fim)) throw erroApi("PERIODO_INVALIDO");
    const ausencia = {
      id: db.seq.ausencia++, crianca_id: c.id, registrada_por: u.id, motivo: String(motivo).trim(),
      inicio: isoSP(inicio), fim: isoSP(fim), atestado_path: atestado_path || null,
    };
    db.ausencias.push(ausencia);
    return { id: ausencia.id, crianca_id: c.id, motivo: ausencia.motivo, inicio: ausencia.inicio, fim: ausencia.fim, atestado_path: ausencia.atestado_path };
  });

/** GET /api/notificacoes: os próprios avisos, mais recentes primeiro. */
export const listarNotificacoes = () =>
  rota(() => {
    const u = sessao();
    return db.notificacoes
      .filter((n) => n.destinatario_id === u.id)
      .sort((a, b) => Date.parse(b.criada_em) - Date.parse(a.criada_em));
  });

/** PATCH /api/notificacoes/[id] */
export const marcarNotificacaoLida = (id) =>
  rota(() => {
    const u = sessao();
    const n = db.notificacoes.find((x) => x.id === Number(id) && x.destinatario_id === u.id);
    if (!n) throw erroApi("NAO_ENCONTRADO");
    n.lida_em = n.lida_em || isoSP(agora());
    return { id: n.id, lida_em: n.lida_em };
  });
