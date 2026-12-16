"use client";

import { useAvisos } from "@/components/acesso/avisos";
import { useRef, useState } from "react";
import { agora, decidirPedidoCadastro, listarPedidosCadastro } from "@/lib/exemplos/api";
import { diaSP } from "@/lib/exemplos/tempo";
import { atualizarContadores } from "@/components/acesso/contadores";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Cartao from "@/components/ui/Cartao";
import Carregando from "@/components/ui/Carregando";
import Icone from "@/components/ui/Icone";
import MensagemErro from "@/components/ui/MensagemErro";
import useCarga from "@/components/pais/useCarga";
import { quandoTexto } from "@/components/pais/formatar";
import { plural } from "@/components/coordenacao/rotulos";

const carregar = () => listarPedidosCadastro();

/** RF01: pedidos de cadastro. Aprovar ou recusar tira o pedido da lista de pendentes. */
export default function Pedidos() {
  const { dados, erro, carregando, recarregar, definir } = useCarga(carregar, "pedidos");
  useAvisos(recarregar);
  const [ocupado, setOcupado] = useState(null);
  const [erroAcao, setErroAcao] = useState(null);
  const [resultado, setResultado] = useState("");
  const titulo = useRef(null);
  const hoje = diaSP(agora());

  async function decidir(pedido, aprovar) {
    if (ocupado != null) return;
    setErroAcao(null);
    setResultado("");
    setOcupado(pedido.id);
    try {
      const { status } = await decidirPedidoCadastro(pedido.id, { aprovar });
      definir((lista) => lista.map((p) => (p.id === pedido.id ? { ...p, status } : p)));
      setResultado(`Cadastro de ${pedido.nome} ${aprovar ? "aprovado" : "recusado"}.`);
      atualizarContadores();
      setTimeout(() => titulo.current?.focus(), 0);
    } catch (err) {
      if (err?.codigo === "NAO_ENCONTRADO") {
        // Pedido já decidido em outro lugar: atualiza a lista (antes de liberar novos cliques) e os contadores.
        setErroAcao({ codigo: err.codigo, mensagem: "Este pedido já foi decidido ou não existe mais. A lista foi atualizada." });
        await recarregar({ silencioso: true });
        atualizarContadores();
      } else {
        setErroAcao(err);
      }
    } finally {
      setOcupado(null);
    }
  }

  const pendentes = dados?.filter((p) => p.status === "pendente") ?? [];
  const decididos = dados?.filter((p) => p.status !== "pendente").reverse() ?? [];

  return (
    <main className="sb-pagina sb-pagina--larga" aria-labelledby="titulo-pedidos">
      <div>
        <h1 id="titulo-pedidos" ref={titulo} tabIndex={-1}>Pedidos de cadastro</h1>
        {dados && <p>{pendentes.length === 0 ? "Nenhum pedido esperando." : `${plural(pendentes.length, "pedido esperando", "pedidos esperando")} sua decisão.`}</p>}
      </div>

      <div role="status" aria-live="polite">{resultado && <p><strong>{resultado}</strong></p>}</div>
      {carregando && <Carregando rotulo="Buscando pedidos…" bloco />}
      {erro && <MensagemErro erro={erro} aoTentarDeNovo={() => recarregar()} />}
      {erroAcao && <MensagemErro erro={erroAcao} />}

      {dados && pendentes.length === 0 && (
        <Cartao como="div" className="sb-vazio"><p>Tudo em dia. Novos pedidos aparecem aqui.</p></Cartao>
      )}

      {pendentes.length > 0 && (
        <ul className="sb-lista-coord">
          {pendentes.map((p) => (
            <Cartao como="li" key={p.id} className="sb-linha-coord">
              <div className="sb-linha-coord__dados">
                <h2>{p.nome}</h2>
                <p>{p.telefone ? `${p.telefone} · ` : ""}pediu {quandoTexto(p.pedido_em, hoje)}</p>
              </div>
              <div className="sb-linha-coord__acoes">
                <BotaoAdesivo variante="primario" icone="visto" aria-disabled={ocupado != null || undefined} onClick={() => decidir(p, true)}>
                  {ocupado === p.id ? "Enviando…" : "Aprovar"}<span className="sb-so-leitor">: {p.nome}</span>
                </BotaoAdesivo>
                <BotaoAdesivo variante="perigo" icone="fechar" aria-disabled={ocupado != null || undefined} onClick={() => decidir(p, false)}>
                  Recusar<span className="sb-so-leitor">: {p.nome}</span>
                </BotaoAdesivo>
              </div>
            </Cartao>
          ))}
        </ul>
      )}

      {decididos.length > 0 && (
        <Cartao titulo="Já decididos" nivelTitulo="h2">
          <p>Quem foi recusado pode pedir de novo; o pedido novo aparece na lista acima.</p>
          <ul className="sb-lista-decididos">
            {decididos.map((p) => (
              <li key={p.id}>
                <Icone nome={p.status === "aprovado" ? "visto" : "fechar"} tamanho={18} />
                <span>{p.nome}: {p.status === "aprovado" ? "aprovado" : "recusado"}</span>
              </li>
            ))}
          </ul>
        </Cartao>
      )}
    </main>
  );
}
