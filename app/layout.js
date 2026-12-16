import localFont from "next/font/local";
import "./globals.css";

// Nunito variável, copiada de prototipo/assets (licença OFL em app/fonts/LICENSE).
const nunito = localFont({
  src: "./fonts/nunito-latin-wght-normal.woff2",
  weight: "200 1000",
  display: "swap",
  variable: "--fonte-nunito",
});

export const metadata = {
  title: { default: "SupaBaby", template: "%s · SupaBaby" },
  description: "Agenda digital da creche: rotina, necessidades e avisos.",
  icons: { icon: "/simbolo.svg" },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FFF8F0",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR" className={nunito.variable}>
      <body>{children}</body>
    </html>
  );
}
