import Agora from "./Agora";

export const metadata = { title: "Agora" };

export default async function Pagina({ searchParams }) {
  const { necessidade } = await searchParams;
  const id = Number(necessidade);
  return <Agora avisoId={Number.isSafeInteger(id) && id > 0 ? id : null} />;
}
