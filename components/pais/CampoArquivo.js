"use client";

import { useEffect, useId, useRef, useState } from "react";
import { enviarAnexo } from "@/lib/exemplos/api";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Icone from "@/components/ui/Icone";
import MensagemErro from "@/components/ui/MensagemErro";

/**
 * Anexo de receita ou de atestado (POST /api/criancas/[id]/anexos). O arquivo sobe assim que é escolhido
 * (enviarAnexo antes do envio do formulário) e o formulário guarda só o caminho devolvido.
 * valor: { path, nome } ou null. aoMudar recebe o novo valor. `aoOcupar` avisa o formulário durante o envio.
 */
export default function CampoArquivo({ rotulo, tipo, criancaId, valor, aoMudar, aoOcupar, ajuda, obrigatorio = false, invalido = false, idAjuda }) {
  const id = useId();
  const entrada = useRef(null);
  const upload = useRef(null);
  const botaoTrocar = useRef(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);
  const [rodada, setRodada] = useState(0); // troca a chave do input para limpar o arquivo escolhido

  useEffect(() => () => upload.current?.abort(), []);

  async function escolher(e) {
    const campo = e.currentTarget;
    const arquivo = campo.files?.[0];
    if (!arquivo) return;
    upload.current?.abort();
    const controle = new AbortController();
    upload.current = controle;
    // O campo pode ter saído do formulário enquanto a resposta estava a caminho.
    const atual = () => entrada.current === campo && !controle.signal.aborted;
    setErro(null);
    setEnviando(true);
    aoOcupar?.(true);
    try {
      const { path } = await enviarAnexo(criancaId, { arquivo, tipo, signal: controle.signal });
      if (!atual()) return;
      aoMudar({ path, nome: arquivo.name });
      setTimeout(() => botaoTrocar.current?.focus(), 0);
    } catch (err) {
      if (!atual()) return;
      setErro(err);
      setRodada((r) => r + 1);
      setTimeout(() => entrada.current?.focus(), 0);
    } finally {
      if (atual()) {
        upload.current = null;
        setEnviando(false);
        aoOcupar?.(false);
      }
    }
  }

  function remover() {
    aoMudar(null);
    setErro(null);
    setRodada((r) => r + 1);
    setTimeout(() => entrada.current?.focus(), 0);
  }

  const idErro = `${id}-erro`;
  return (
    <div className="sb-arquivo">
      {valor ? (
        <>
          <p className="sb-arquivo__rotulo" id={`${id}-rotulo`}>{rotulo}{obrigatorio && <span aria-hidden="true"> *</span>}</p>
          <div className="sb-arquivo__feito" role="status">
            <Icone nome="visto" tamanho={22} />
            <span className="sb-arquivo__nome">{tipo === "receita" ? "Receita anexada" : "Atestado anexado"}: {valor.nome}</span>
          </div>
          <BotaoAdesivo ref={botaoTrocar} variante="discreto" icone="fechar" onClick={remover}>
            Trocar arquivo<span className="sb-so-leitor"> {tipo === "receita" ? "da receita" : "do atestado"} {valor.nome}</span>
          </BotaoAdesivo>
        </>
      ) : (
        <label className="sb-arquivo__campo">
          <span>{rotulo}{obrigatorio && <span aria-hidden="true"> *</span>}</span>
          <input
            key={rodada} ref={entrada} type="file" name={tipo} accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
            onChange={escolher} disabled={enviando} aria-required={obrigatorio ? "true" : undefined}
            aria-invalid={invalido || erro ? "true" : undefined}
            aria-describedby={[idAjuda, ajuda ? `${id}-ajuda` : null, erro ? idErro : null].filter(Boolean).join(" ") || undefined}
          />
        </label>
      )}
      {enviando && <p role="status" className="sb-arquivo__enviando">Enviando o arquivo…</p>}
      {ajuda && !valor && <small id={`${id}-ajuda`}>{ajuda}</small>}
      {erro && <MensagemErro id={idErro} erro={erro} />}
    </div>
  );
}
