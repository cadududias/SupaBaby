import { Suspense } from "react";
import Carregando from "@/components/ui/Carregando";
import Hoje from "./Hoje";

export const metadata = { title: "Hoje" };

export default function Pagina() {
  return (
    <Suspense fallback={<main className="sb-pagina"><Carregando rotulo="Abrindo…" bloco /></main>}>
      <Hoje />
    </Suspense>
  );
}
