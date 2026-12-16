import { Suspense } from "react";
import Carregando from "@/components/ui/Carregando";
import Registrar from "./Registrar";

export const metadata = { title: "Registrar" };

export default function Pagina() {
  return (
    <Suspense fallback={<main className="sb-pagina"><Carregando rotulo="Abrindo…" bloco /></main>}>
      <Registrar />
    </Suspense>
  );
}
