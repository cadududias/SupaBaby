"use client";

import { useState } from "react";
import { baixarAnexo } from "@/lib/exemplos/api";
import BotaoAdesivo from "./BotaoAdesivo";
import MensagemErro from "./MensagemErro";

const extensoes = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };

export default function BaixarAnexo({ criancaId, tipo, registroId }) {
  const [baixando, setBaixando] = useState(false);
  const [erro, setErro] = useState(null);

  async function baixar() {
    setBaixando(true);
    setErro(null);
    try {
      const arquivo = await baixarAnexo(criancaId, { tipo, registro_id: registroId });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(arquivo);
      link.download = `${tipo}-${registroId}.${extensoes[arquivo.type] || "bin"}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch (err) {
      setErro(err);
    } finally {
      setBaixando(false);
    }
  }

  return (
    <div>
      <BotaoAdesivo variante="discreto" disabled={baixando} onClick={baixar}>
        {baixando ? "Baixando…" : "Baixar " + tipo}
      </BotaoAdesivo>
      {erro && <MensagemErro erro={erro} />}
    </div>
  );
}
