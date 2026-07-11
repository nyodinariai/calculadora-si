import type { Metadata } from "next";
import Link from "next/link";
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
      <body>
        {children}
        <footer className="border-t border-slate-200 bg-white px-4 py-5 text-center text-xs text-slate-500">
          <Link
            href="/privacidade"
            className="font-medium text-si-blue underline-offset-4 hover:underline"
          >
            Política de Privacidade
          </Link>
        </footer>
      </body>
    </html>
  );
}
