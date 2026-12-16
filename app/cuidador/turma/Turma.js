"use client";

import { useAvisos } from "@/components/acesso/avisos";
import { useEffect, useMemo, useState } from "react";
import { agora, listarTurmas } from "@/lib/exemplos/api";
import BotaoAdesivo from "@/components/ui/BotaoAdesivo";
import Cartao from "@/components/ui/Cartao";
import Carregando from "@/components/ui/Carregando";
import MensagemErro from "@/components/ui/MensagemErro";
import Pilula from "@/components/ui/Pilula";
import { AGORA_ATUALIZA_MS, carregarPainel, ausenteAgora, estadoAgora } from "@/components/cuidador/painel";
import useCarga from "@/components/pais/useCarga";
import { idadeTexto, iniciais, primeiroNome } from "@/components/pais/formatar";
import { diaSP } from "@/lib/exemplos/tempo";

const carregar = async () => {
  const [painel, turmas] = await Promise.all([carregarPainel(), listarTurmas()]);
  return { painel, turmas };
};

export default function Turma() {
  const carga = useCarga(carregar, "turma");
  const { recarregar } = carga;
  useAvisos(recarregar);
  const [relogio, setRelogio] = useState(() => agora());

  useEffect(() => {
    const t = setInterval(() => {
      if (document.hidden) return;
      setRelogio(agora());
      recarregar({ silencioso: true });
    }, AGORA_ATUALIZA_MS);
    return () => clearInterval(t);
  }, [recarregar]);

  const cartoes = useMemo(
    () =>
      (carga.dados?.painel ?? []).map(({ crianca, necessidades, ausencias }) => {
        const estados = necessidades.map((n) => estadoAgora(n, ausencias, relogio));
        return {
          crianca,
          ausente: ausenteAgora(ausencias, relogio),
          // Pendências: o que ainda falta registrar (as atrasadas contam e aparecem em separado).
          pendentes: estados.filter((e) => ["atrasada", "proxima", "pendente"].includes(e)).length,
          atrasadas: estados.filter((e) => e === "atrasada").length,
        };
      }),
    [carga.dados, relogio],
  );

  const turmas = carga.dados?.turmas ?? [];
  const hoje = diaSP(relogio);

  return (
    <main className="sb-pagina" aria-labelledby="titulo-turma">
      <div>
        <h1 id="titulo-turma">Turma</h1>
        {carga.dados && turmas.length > 0 && <p>{turmas.map((t) => t.nome).join(" · ")}</p>}
      </div>

      {carga.carregando && <Carregando rotulo="Buscando a turma…" bloco />}
      {carga.erro && <MensagemErro erro={carga.erro} aoTentarDeNovo={() => carga.recarregar()} />}

      {carga.dados && cartoes.length === 0 && (
        <Cartao como="div" className="sb-vazio">
          {turmas.length > 0 ? (
            <>
              <p><strong>Sua turma ainda não tem crianças.</strong></p>
              <p>Quando a coordenação enturmar crianças, elas aparecem aqui.</p>
            </>
          ) : (
            <>
              <p><strong>Você ainda não tem turma.</strong></p>
              <p>A coordenação precisa atribuir uma turma a você. Quando isso acontecer, as crianças aparecem aqui.</p>
            </>
          )}
        </Cartao>
      )}

      {cartoes.length > 0 && (
        <ul className="sb-grade-turma" aria-label="Crianças da turma">
          {cartoes.map(({ crianca, ausente, pendentes, atrasadas }) => (
            <li key={crianca.id}>
              <Cartao
                como="div" className={`sb-crianca-turma${ausente ? " sb-crianca-turma--ausente" : ""}`}
                destaque={!ausente && atrasadas > 0 ? "atrasada" : undefined} data-ausente={ausente || undefined}
              >
                <span className="sb-avatar sb-avatar--foto" aria-hidden="true">{iniciais(crianca.nome)}</span>
                <h2>{crianca.nome}</h2>
                <p className="sb-crianca-turma__idade">{idadeTexto(crianca.data_nascimento, hoje)}</p>
                {ausente ? (
                  <Pilula situacao="suspensa" rotulo="Ausente hoje" />
                ) : (
                  <div className="sb-crianca-turma__contagem">
                    <p className="sb-widget__numero" aria-hidden="true">{pendentes}</p>
                    <p className="sb-widget__rotulo"><span className="sb-so-leitor">{pendentes} </span>{pendentes === 1 ? "pendência" : "pendências"}</p>
                    {atrasadas > 0 && <Pilula situacao="atrasada" rotulo={`${atrasadas} em atraso`} />}
                  </div>
                )}
                <div className="sb-crianca-turma__acoes">
                  <BotaoAdesivo href="/cuidador/agora" icone="relogio">
                    Ver agora
                  </BotaoAdesivo>
                  <BotaoAdesivo href={`/cuidador/registrar?crianca=${crianca.id}`} icone="mais">
                    Registrar<span className="sb-so-leitor"> rotina de {primeiroNome(crianca.nome)}</span>
                  </BotaoAdesivo>
                </div>
              </Cartao>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
