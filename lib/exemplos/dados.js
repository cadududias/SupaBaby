// Dados de exemplo no formato do contrato (docs/05-rotas.md), vindos de db/dados.sql e prototipo/modelo.js.
// Tudo fictício. Os horários são relativos a "hoje" em São Paulo e o relógio de exemplo começa às 13:05,
// para a demonstração já ter uma necessidade atrasada. As mudanças ficam em memória, na mesma aba.
import { FUSO, diaSP, instanteDe, isoSP, normaliza, ocorreNoDia, somaDias } from "./regras-exemplo.js";

const abertura = Date.now();
export const HOJE = new Intl.DateTimeFormat("sv-SE", { timeZone: FUSO }).format(abertura);
const inicioRelogio = Date.parse(instanteDe(HOJE, "13:05"));
/** Relógio de exemplo: começa às 13:05 de hoje e segue em tempo real. */
export const agora = () => new Date(inicioRelogio + (Date.now() - abertura));

// ---------- Usuários (UUIDs fixos, como no contrato) ----------
const uuid = (n) => `f0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
export const ID = {
  helena: uuid(1), ana: uuid(2), bia: uuid(3), carla: uuid(4),
  joana: uuid(5), caio: uuid(6), marcos: uuid(7), rafael: uuid(8), bruno: uuid(9),
};

const usuarios = [
  { id: ID.helena, nome: "Helena Prado", email: "coordenacao@supababy.test", telefone: "(41) 90000-0001", papel: "coordenador", status_cadastro: "aprovado" },
  { id: ID.ana, nome: "Ana Souza", email: "ana@supababy.test", telefone: "(41) 90000-0101", papel: "cuidador", status_cadastro: "aprovado" },
  { id: ID.bia, nome: "Beatriz Costa", email: "bia@supababy.test", telefone: "(41) 90000-0102", papel: "cuidador", status_cadastro: "aprovado" },
  { id: ID.carla, nome: "Carla Mendes", email: "carla@supababy.test", telefone: "(41) 90000-0103", papel: "cuidador", status_cadastro: "aprovado" },
  { id: ID.joana, nome: "Joana Lima", email: "joana@supababy.test", telefone: "(41) 90000-0201", papel: "pais", status_cadastro: "aprovado" },
  { id: ID.caio, nome: "Caio Lima", email: "caio@supababy.test", telefone: "(41) 90000-0202", papel: "pais", status_cadastro: "aprovado" },
  { id: ID.marcos, nome: "Marcos Oliveira", email: "marcos@supababy.test", telefone: "(41) 90000-0203", papel: "pais", status_cadastro: "aprovado" },
  { id: ID.rafael, nome: "Rafael Dias", email: "rafael@supababy.test", telefone: "(41) 90000-0204", papel: "pais", status_cadastro: "pendente" },
  { id: ID.bruno, nome: "Bruno Alves", email: "bruno@supababy.test", telefone: "(41) 90000-0205", papel: "pais", status_cadastro: "recusado" },
];

const pedidos_cadastro = [
  { id: 1, usuario_id: ID.joana, pedido_em: isoSP(instanteDe(somaDias(HOJE, -30), "08:30")), status: "aprovado" },
  { id: 2, usuario_id: ID.caio, pedido_em: isoSP(instanteDe(somaDias(HOJE, -30), "08:40")), status: "aprovado" },
  { id: 3, usuario_id: ID.marcos, pedido_em: isoSP(instanteDe(somaDias(HOJE, -20), "09:00")), status: "aprovado" },
  { id: 4, usuario_id: ID.bruno, pedido_em: isoSP(instanteDe(somaDias(HOJE, -5), "10:00")), status: "recusado" },
  { id: 5, usuario_id: ID.rafael, pedido_em: isoSP(instanteDe(HOJE, "08:30")), status: "pendente" },
];

const turmas = [
  { id: 1, nome: "Berçário I A", faixa_etaria: "bercario_1" },
  { id: 2, nome: "Berçário II A", faixa_etaria: "bercario_2" },
  { id: 3, nome: "Maternal I A", faixa_etaria: "maternal_1" },
];
const cuidadores_turmas = [
  { cuidador_id: ID.ana, turma_id: 1 },
  { cuidador_id: ID.bia, turma_id: 2 },
];

const cadastro = isoSP(instanteDe(somaDias(HOJE, -15), "09:00"));
const criancas = [
  { id: 1, nome: "Alice Lima", data_nascimento: somaDias(HOJE, -306), turma_id: 1, enturmada_em: cadastro, cadastrada_por: ID.joana, cadastrada_em: cadastro },
  { id: 2, nome: "Theo Oliveira", data_nascimento: somaDias(HOJE, -610), turma_id: 2, enturmada_em: cadastro, cadastrada_por: ID.marcos, cadastrada_em: cadastro },
  { id: 3, nome: "Lara Oliveira", data_nascimento: somaDias(HOJE, -916), turma_id: null, enturmada_em: null, cadastrada_por: ID.marcos, cadastrada_em: cadastro },
];
const responsaveis = [
  { crianca_id: 1, usuario_id: ID.joana },
  { crianca_id: 1, usuario_id: ID.caio },
  { crianca_id: 2, usuario_id: ID.marcos },
  { crianca_id: 3, usuario_id: ID.marcos },
];

const fichas_saude = {
  1: { alergias: "Proteína do leite de vaca (APLV)", restricoes_alimentares: "Sem leite de vaca e derivados", condicoes_saude: null, tipo_sanguineo: "O+", plano_saude: "Unimed Curitiba", pediatra_nome: "Dra. Paula Tanaka", pediatra_telefone: "(41) 3000-1000" },
  2: { alergias: null, restricoes_alimentares: null, condicoes_saude: "Bronquite; usa bombinha só com receita", tipo_sanguineo: "A+", plano_saude: null, pediatra_nome: "Dr. Sérgio Ramos", pediatra_telefone: "(41) 3000-2000" },
  3: { alergias: "Dipirona", restricoes_alimentares: null, condicoes_saude: null, tipo_sanguineo: "A+", plano_saude: null, pediatra_nome: "Dr. Sérgio Ramos", pediatra_telefone: "(41) 3000-2000" },
};

// ---------- Rotina de hoje da Alice, registrada pela Ana (RF07 a RF10) ----------
const quando = (hhmm) => instanteDe(HOJE, hhmm);
const reg = (id, extra) => ({ id, crianca_id: 1, registrado_por: ID.ana, registrado_em: quando("11:30"), ...extra });
const alimentacoes = [
  reg(1, { horario: quando("08:30"), oferecido: "Mamadeira de fórmula extensamente hidrolisada (APLV)", aceitacao: "tudo", mamadeira_ml: 180 }),
  reg(2, { horario: quando("11:00"), oferecido: "Papinha de mandioquinha com frango", aceitacao: "metade", mamadeira_ml: null }),
];
const sonos = [reg(1, { inicio: quando("09:00"), fim: quando("10:15"), qualidade: "boa" })];
const fraldas = [
  reg(1, { horario: quando("08:00"), tipo: "xixi", consistencia: null }),
  reg(2, { horario: quando("10:30"), tipo: "coco", consistencia: "pastosa, normal" }),
];
const humor_atividades = [reg(1, { horario: quando("10:20"), humor: "feliz", atividades: "Música com chocalhos e tapete sensorial" })];
const ocorrencias = [
  { id: 1, crianca_id: 1, registrada_por: ID.ana, tipo: "mordida", descricao: "Mordida leve no braço durante a brincadeira. Feita compressa fria; sem marca depois de 20 minutos.", ocorrida_em: quando("10:40") },
];

// ---------- Necessidades, recorrências e ausências (RF12 a RF22) ----------
const avulsa = (id, extra) => ({
  id, crianca_id: 1, criada_por: ID.joana, categoria: "outros", prioridade: "normal", medicamento: null, dose: null,
  receita_path: null, status: "pendente", recorrencia_id: null, criada_em: quando("07:00"), ...extra,
});
const necessidades = [
  avulsa(1, { categoria: "leite_materno", prioridade: "alta", descricao: "Leite materno congelado, 150 ml (aquecer em banho-maria)", previsto_para: quando("08:15"), status: "atendida" }),
  avulsa(2, { categoria: "higiene", descricao: "Passar pomada contra assadura em toda troca", previsto_para: quando("07:45"), status: "nao_executada" }),
  avulsa(3, { categoria: "outros", prioridade: "baixa", descricao: "Trocar a roupa depois do almoço", previsto_para: quando("13:00") }),
];
const atendimentos = { 1: { atendida_por: ID.ana, atendida_em: quando("08:20") } };
const nao_execucoes = { 2: { registrada_por: ID.ana, registrada_em: quando("08:05"), justificativa: "A pomada não veio na mochila hoje." } };

const recorrencias = [
  {
    id: 1, crianca_id: 1, criada_por: ID.joana, status: "ativa", categoria: "alimentacao", prioridade: "normal",
    descricao: "Mamadeira de fórmula extensamente hidrolisada (APLV), 180 ml", medicamento: null, dose: null, receita_path: null,
    horarios: ["10:00"], dias_semana: [1, 2, 3, 4, 5], data_inicio: HOJE, data_fim: null,
  },
  {
    id: 2, crianca_id: 2, criada_por: ID.marcos, status: "ativa", categoria: "medicacao", prioridade: "alta",
    descricao: "Antibiótico para otite", medicamento: "Amoxicilina 250 mg/5 ml", dose: "5 ml", receita_path: "receitas/theo-amoxicilina.pdf",
    horarios: ["08:00", "16:00"], dias_semana: [1, 2, 3, 4, 5, 6, 7], data_inicio: HOJE, data_fim: somaDias(HOJE, 6),
  },
];

const ausencias = [
  {
    id: 1, crianca_id: 2, registrada_por: ID.marcos, motivo: "Febre e otite; em tratamento em casa",
    inicio: instanteDe(HOJE, "00:00"), fim: instanteDe(somaDias(HOJE, 2), "00:00"), atestado_path: "atestados/theo-otite.pdf",
  },
];

// Avisos que os gatilhos do banco gerariam (schema.sql): pedido de cadastro e criança nova avisam a coordenação,
// ocorrência avisa os responsáveis. O dados.sql não os insere, então simulamos aqui.
const notificacoes = [
  { id: 1, destinatario_id: ID.helena, tipo: "pedido_cadastro", pedido_cadastro_id: 5, criada_em: pedidos_cadastro[4].pedido_em, lida_em: null },
  { id: 2, destinatario_id: ID.helena, tipo: "crianca_cadastrada", crianca_id: 3, criada_em: cadastro, lida_em: null },
  { id: 3, destinatario_id: ID.joana, tipo: "ocorrencia", ocorrencia_id: 1, crianca_id: 1, criada_em: quando("10:40"), lida_em: null },
  { id: 4, destinatario_id: ID.caio, tipo: "ocorrencia", ocorrencia_id: 1, crianca_id: 1, criada_em: quando("10:40"), lida_em: null },
].map((n) => ({ pedido_cadastro_id: null, crianca_id: null, ocorrencia_id: null, necessidade_id: null, ...n }));

/** Estado em memória. As funções de api.js leem e mudam este objeto. */
export const db = {
  usuarios, pedidos_cadastro, turmas, cuidadores_turmas, criancas, responsaveis, fichas_saude,
  alimentacoes, sonos, fraldas, humor_atividades, ocorrencias, necessidades, atendimentos, nao_execucoes,
  recorrencias, ausencias, notificacoes, anexos: [],
  seq: { pedido: 6, turma: 4, crianca: 4, alimentacao: 3, sono: 2, fralda: 3, humor: 2, ocorrencia: 2, necessidade: 4, recorrencia: 3, ausencia: 2, notificacao: 5, anexo: 1 },
};

// ---------- Motor das recorrências ----------
const mesmoRemedio = (a, b) => a.crianca_id === b.crianca_id && a.categoria === "medicacao" && b.categoria === "medicacao" && normaliza(a.medicamento) === normaliza(b.medicamento);

/** Já existe necessidade da mesma criança, mesmo medicamento e mesmo instante? (ignora caixa e espaços nas pontas) */
export function existeMedicacaoNoInstante(crianca_id, medicamento, instante, ignorarId) {
  return db.necessidades.some(
    (n) => n.id !== ignorarId && n.categoria === "medicacao" && n.crianca_id === crianca_id &&
      normaliza(n.medicamento) === normaliza(medicamento) && Date.parse(n.previsto_para) === Date.parse(instante),
  );
}

/** Horários previstos pela série nos próximos `dias` dias (hoje + 0 a hoje + dias, inclusive), como [{dia, instante}]. */
function instantesDaSerie(serie, dias) {
  const saida = [];
  for (let n = 0; n <= dias; n++) {
    const dia = somaDias(diaSP(agora()), n);
    if (!ocorreNoDia(serie, dia)) continue;
    for (const h of [...serie.horarios].sort()) saida.push(instanteDe(dia, h));
  }
  return saida;
}

/** Gera as pendências de hoje a hoje+7 (como o gerador do banco). Medicação repetida é ignorada (ON CONFLICT DO NOTHING). */
export function gerarNecessidades(serie, { incluirPassado = false } = {}) {
  let criadas = 0;
  for (const instante of instantesDaSerie(serie, 7)) {
    if (!incluirPassado && Date.parse(instante) <= agora().getTime()) continue;
    if (db.necessidades.some((n) => n.recorrencia_id === serie.id && Date.parse(n.previsto_para) === Date.parse(instante))) continue;
    if (serie.categoria === "medicacao" && existeMedicacaoNoInstante(serie.crianca_id, serie.medicamento, instante)) continue;
    db.necessidades.push({
      id: db.seq.necessidade++, crianca_id: serie.crianca_id, criada_por: serie.criada_por, categoria: serie.categoria,
      prioridade: serie.prioridade, descricao: serie.descricao, medicamento: serie.medicamento, dose: serie.dose,
      receita_path: serie.receita_path, previsto_para: instante, status: "pendente", recorrencia_id: serie.id, criada_em: isoSP(agora()),
    });
    criadas++;
  }
  return criadas;
}

/** Instantes futuros (até o 7º dia, inclusive) em que outra necessidade já ocupa o mesmo medicamento. */
export function horariosIgnorados(serie) {
  if (serie.status !== "ativa" || serie.categoria !== "medicacao") return [];
  const agoraMs = agora().getTime();
  const achados = new Set();
  for (const instante of instantesDaSerie(serie, 7)) {
    const t = Date.parse(instante);
    if (t <= agoraMs) continue;
    const propria = db.necessidades.some((n) => n.recorrencia_id === serie.id && Date.parse(n.previsto_para) === t);
    if (propria) continue;
    const ocupado = db.necessidades.some((n) => mesmoRemedio(n, serie) && Date.parse(n.previsto_para) === t && n.recorrencia_id !== serie.id);
    if (ocupado) achados.add(t);
  }
  return [...achados].sort((a, b) => a - b).map((t) => isoSP(new Date(t)));
}

// No exemplo geramos também os horários de hoje que já passaram, para a demonstração ter necessidades atrasadas.
for (const serie of recorrencias) gerarNecessidades(serie, { incluirPassado: true });
