import Ficha from "./Ficha";

export const metadata = { title: "Ficha de saúde" };

export default async function Pagina({ params }) {
  const { id } = await params;
  return <Ficha id={id} />;
}
