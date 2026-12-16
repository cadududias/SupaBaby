import { Suspense } from "react";
import Carregando from "@/components/ui/Carregando";
import Necessidades from "./Necessidades";

export const metadata = { title: "Necessidades" };

export default function Pagina() {
  return (
    <Suspense fallback={<main className="sb-pagina"><Carregando rotulo="Abrindo…" bloco /></main>}>
      <Necessidades />
    </Suspense>
  );
}
