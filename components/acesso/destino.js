// Para onde cada pessoa vai depois de entrar (RF01). Usado por /, /entrar, /aguardando e pelos layouts das áreas.
export const AREAS = { pais: "/pais/hoje", cuidador: "/cuidador/agora", coordenador: "/coordenacao" };

/** `me` é o retorno de buscarMe(): objeto, ou null quando a sessão ainda não tem perfil. */
export function destinoDe(me) {
  if (!me) return "/pedir-cadastro";
  if (me.status_cadastro === "pendente" || me.status_cadastro === "recusado") return "/aguardando";
  return AREAS[me.papel] || "/entrar";
}
