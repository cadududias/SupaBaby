// Itens de cada barra, conforme docs/tarefas/Doc 3.md (B.3) e docs/04-layout-e-design.md.
// A barra inferior tem 4 itens (pais e cuidador). A lateral é da coordenação.
export const ITENS_PAIS = [
  { href: "/pais/hoje", rotulo: "Hoje", icone: "agenda" },
  { href: "/pais/necessidades", rotulo: "Necessidades", icone: "pedidos" },
  { href: "/pais/criancas", rotulo: "Crianças", icone: "crianca" },
  { href: "/pais/avisos", rotulo: "Avisos", icone: "sino", contadorRotulo: "não lidos" },
];

export const ITENS_CUIDADOR = [
  { href: "/cuidador/turma", rotulo: "Turma", icone: "turma" },
  { href: "/cuidador/agora", rotulo: "Agora", icone: "relogio" },
  { href: "/cuidador/registrar", rotulo: "Registrar", icone: "mais" },
  { href: "/cuidador/avisos", rotulo: "Avisos", icone: "sino", contadorRotulo: "não lidos" },
];

export const ITENS_COORDENACAO = [
  { href: "/coordenacao", rotulo: "Painel", icone: "inicio" },
  { href: "/coordenacao/pedidos", rotulo: "Pedidos", icone: "pedidos" },
  { href: "/coordenacao/criancas-sem-turma", rotulo: "Crianças sem turma", icone: "crianca" },
  { href: "/coordenacao/turmas", rotulo: "Turmas", icone: "turma" },
  { href: "/coordenacao/cuidadores", rotulo: "Cuidadores", icone: "grupo" },
];
