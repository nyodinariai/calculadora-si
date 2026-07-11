import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Simulador Patrimonial | SI Consórcios",
  description:
    "Compare consórcio, financiamento, Tesouro Selic/CDI e FIIs para conquistar seu imóvel."
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
