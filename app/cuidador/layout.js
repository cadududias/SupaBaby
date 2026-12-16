import AreaProtegida from "@/components/acesso/AreaProtegida";

export default function Layout({ children }) {
  return <AreaProtegida papel="cuidador">{children}</AreaProtegida>;
}
