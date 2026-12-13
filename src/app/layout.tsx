import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ByFabia | Alta Moda Artesanal em Crochê",
  description:
    "Peças exclusivas feitas à mão em fios nobres. Vestidos, conjuntos e resort wear artesanal com envio para todo o Brasil.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-sand-50 text-sand-900 antialiased selection:bg-terracotta-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
