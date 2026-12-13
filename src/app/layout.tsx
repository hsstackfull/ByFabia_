import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BYFABIA | Coleção Ateliê Nº 01",
  description: "O crochê sob a ótica da alta-costura.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-atelier-bg text-atelier-ink antialiased">
        {children}
      </body>
    </html>
  );
}
