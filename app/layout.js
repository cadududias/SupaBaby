// Layout inicial da base. A partir do merge, só o Grégori (Doc 3) edita.
import "./globals.css";

export const metadata = {
  title: "SupaBaby",
  description: "Agenda digital da creche: rotina, necessidades e avisos.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
