import AreaProtegida from "@/components/acesso/AreaProtegida";

export default function Layout({ children }) {
  return <AreaProtegida papel="coordenador">{children}</AreaProtegida>;
}
