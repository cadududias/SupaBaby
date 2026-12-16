import { agora } from "../../lib/exemplos/api.js";

export const estadoInicial = (chave) => ({ chave, dados: null, erro: null, carregando: true, atualizadoEm: null });

// Cada chave tem uma única leitura válida. Uma gravação pode terminar antes dela.
export function criarCarga(chave, carregar, setEstado) {
  let ativa = false;
  let pendente = null;

  async function recarregar({ silencioso = false, automatica = false } = {}) {
    if (!ativa) return;
    // Um timer não pode descartar a resposta de uma rede mais lenta que o intervalo.
    // Agrupe os avisos recebidos durante a leitura em uma única consulta posterior.
    if (automatica && pendente) {
      pendente.repetir = true;
      return;
    }
    const leitura = { invalidada: false, repetir: false };
    pendente = leitura;
    if (!silencioso) {
      setEstado((e) => e.chave === chave ? { ...e, erro: null, carregando: true } : estadoInicial(chave));
    }

    let resultado;
    try {
      const dados = await carregar();
      resultado = { chave, dados, erro: null, carregando: false, atualizadoEm: agora() };
    } catch (erro) {
      resultado = (e) => ({ ...e, erro, carregando: false });
    }
    if (pendente !== leitura) return;
    pendente = null;
    // Se a gravação já iniciou outra consulta, a leitura antiga saiu acima.
    // Caso contrário, reconsulta para não perder itens que chegaram via Realtime.
    if (leitura.invalidada) return recarregar({ silencioso: true });
    setEstado(resultado);
    if (leitura.repetir) return recarregar({ silencioso: true });
  }

  function definir(novo, inicial = null) {
    if (!ativa) return;
    if (pendente) pendente.invalidada = true;
    setEstado((e) => {
      if (e.chave !== chave) return e;
      const anterior = e.dados ?? inicial;
      if (anterior == null && typeof novo === "function") return e;
      return { ...e, dados: typeof novo === "function" ? novo(anterior) : novo, carregando: false };
    });
  }

  function iniciar() {
    ativa = true;
    return recarregar();
  }

  function cancelar() {
    ativa = false;
    pendente = null;
  }

  return { iniciar, cancelar, recarregar, definir };
}
