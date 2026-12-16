"use client";

import { useEffect, useId, useRef, useState } from "react";
import { agora, avisarAusencia } from "@/lib/exemplos/api";
import { diaSP, ms, somaDias } from "@/lib/exemplos/tempo";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Cartao from "@/components/ui/Cartao";
import MensagemErro from "@/components/ui/MensagemErro";
import CampoArquivo from "./CampoArquivo";
import { instanteDoCampo, proximaHoraCheia } from "./calendario";
import { contarSuspensas, textoSuspensas } from "./suspensas";

const periodoOk = (i, f) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(i) && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(f) && ms(instanteDoCampo(f)) > ms(instanteDoCampo(i));

/**
 * Aviso de ausência (RF22): motivo, início, fim e atestado opcional. Mostra antes de enviar quantas necessidades
 * pendentes ficam suspensas e, depois, o mesmo número. aoSalvar({ ausencia, suspensas }).
 */
export default function FormAusencia({ crianca, aoSalvar, aoCancelar }) {
  const idErro = useId();
  const campoMotivo = useRef(null);
  const [motivo, setMotivo] = useState("");
  const [inicio, setInicio] = useState(() => proximaHoraCheia());
  const [fim, setFim] = useState(() => `${somaDias(diaSP(agora()), 1)}T18:00`);
  const [atestado, setAtestado] = useState(null);
  const [subindo, setSubindo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const envioEmCurso = useRef(false);
  const [erro, setErro] = useState(null);
  const [previa, setPrevia] = useState({ chave: null, numero: null, falhou: false });

  useEffect(() => {
    campoMotivo.current?.focus();
  }, []);

  // Prévia: quantas pendências caem no período (só quando o período é válido).
  const chave = periodoOk(inicio, fim) ? `${inicio}|${fim}` : null;
  useEffect(() => {
    if (!chave) return undefined;
    let vivo = true;
    const t = setTimeout(async () => {
      try {
        const numero = await contarSuspensas(crianca.id, instanteDoCampo(inicio), instanteDoCampo(fim));
        if (vivo) setPrevia({ chave, numero, falhou: false });
      } catch {
        if (vivo) setPrevia({ chave, numero: null, falhou: true });
      }
    }, 250);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [chave, crianca.id, inicio, fim]);
  const periodoErrado = erro?.codigo === "PERIODO_INVALIDO";
  const previaAtual = chave && previa.chave === chave ? previa : null;

  async function enviar(e) {
    e.preventDefault();
    if (subindo || envioEmCurso.current) return;
    envioEmCurso.current = true;
    setErro(null);
    setEnviando(true);
    try {
      let suspensas = null;
      if (periodoOk(inicio, fim)) {
        // Conta antes de gravar: depois da ausência as pendências já aparecem como suspensas.
        suspensas = await contarSuspensas(crianca.id, instanteDoCampo(inicio), instanteDoCampo(fim)).catch(() => null);
      }
      const ausencia = await avisarAusencia(crianca.id, {
        motivo, inicio: instanteDoCampo(inicio), fim: instanteDoCampo(fim), atestado_path: atestado?.path ?? null,
      });
      aoSalvar({ ausencia, suspensas });
    } catch (err) {
      envioEmCurso.current = false;
      setErro(err);
      setEnviando(false);
    }
  }

  return (
    <Cartao titulo="Avisar ausência">
      <form className="sb-formulario" onSubmit={enviar}>
        <label>
          Motivo
          <input ref={campoMotivo} name="motivo" required autoComplete="off" placeholder="Ex.: febre, consulta médica" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        </label>
        <div className="sb-duas-colunas">
          <label>
            Início
            <input type="datetime-local" name="inicio" required value={inicio} onChange={(e) => setInicio(e.target.value)} aria-invalid={periodoErrado ? "true" : undefined} aria-describedby={periodoErrado ? idErro : undefined} />
          </label>
          <label>
            Fim
            <input type="datetime-local" name="fim" required value={fim} onChange={(e) => setFim(e.target.value)} aria-invalid={periodoErrado ? "true" : undefined} aria-describedby={periodoErrado ? idErro : undefined} />
          </label>
        </div>
        <CampoArquivo
          rotulo="Atestado (opcional)" tipo="atestado" criancaId={crianca.id} valor={atestado}
          aoMudar={setAtestado} aoOcupar={setSubindo} ajuda="PDF, JPG ou PNG de até 5 MB. Pode avisar a ausência sem atestado."
        />
        <div role="status" aria-live="polite" className="sb-formulario__previa">
          {previaAtual && !previaAtual.falhou && previaAtual.numero != null && (
            <p><strong>{textoSuspensas(previaAtual.numero)}</strong> Elas não geram alerta para a equipe.</p>
          )}
          {chave && !previaAtual && <p>Contando as necessidades do período…</p>}
        </div>
        {erro && <MensagemErro id={idErro} erro={erro} />}
        <div className="sb-formulario__acoes">
          <BotaoAdesivo type="submit" variante="primario" disabled={enviando || subindo}>{enviando ? "Enviando…" : "Avisar ausência"}</BotaoAdesivo>
          <BotaoAdesivo onClick={aoCancelar} disabled={enviando}>Cancelar</BotaoAdesivo>
        </div>
      </form>
    </Cartao>
  );
}
