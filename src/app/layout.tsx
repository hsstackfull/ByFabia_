import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BYFABIA — Alta-Costura em Crochê",
  description: "Loja oficial BYFABIA. Peças exclusivas de crochê artesanal sob encomenda.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
