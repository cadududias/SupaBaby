import { iniciais, primeiroNome } from "./formatar";
import MensagemErro from "@/components/ui/MensagemErro";

/** Crianças da família como botões com iniciais; tocar troca a criança da linha do tempo (04-layout, "Minhas crianças"). */
export default function SeletorCrianca({ criancas, selecionada, aoEscolher }) {
  return (
    <div className="sb-seletor" role="group" aria-label="Criança">
      {selecionada == null && (
        <MensagemErro tipo="aviso" mensagem="A criança deste link está indisponível. Escolha uma criança para continuar." />
      )}
      {criancas.map((c) => (
        <button
          key={c.id}
          type="button"
          className="sb-seletor__item"
          aria-pressed={c.id === selecionada}
          onClick={() => aoEscolher(c.id)}
        >
          <span className="sb-avatar" aria-hidden="true">{iniciais(c.nome)}</span>
          <span>{primeiroNome(c.nome)}</span>
        </button>
      ))}
    </div>
  );
}
