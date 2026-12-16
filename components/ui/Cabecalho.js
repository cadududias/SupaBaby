/**
 * Cabeçalho de pais e cuidador (a barra inferior só tem 4 itens, então o "Sair" fica aqui).
 * acoes: nós React à direita, por exemplo <BotaoAdesivo variante="discreto" icone="sair" onClick={...}>Sair</BotaoAdesivo>.
 */
export default function Cabecalho({ acoes, children }) {
  return (
    <header className="sb-cabecalho">
      <div className="sb-cabecalho__marca">
        <img src="/marca.svg" alt="SupaBaby" width="142" height="30" />
      </div>
      {children}
      {acoes && <div className="sb-cabecalho__acoes">{acoes}</div>}
    </header>
  );
}
