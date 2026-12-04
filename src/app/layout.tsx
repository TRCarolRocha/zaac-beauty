export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { Playfair_Display, Montserrat } from "next/font/google";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-playfair",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-montserrat",
});

export const metadata: Metadata = {
  title: "ZAAC Beauty — Catálogo Oficial",
  description:
    "A beleza está nos detalhes. Cosméticos, perfumaria, maquiagem, skincare e presentes em Altos – PI. Monte sua sacola e envie no WhatsApp.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${playfair.variable} ${montserrat.variable}`}>
      <body className="font-sans bg-[#FDF4F5] text-[#5C3B40] antialiased selection:bg-[#7A1E3A] selection:text-white">
        {children}
      </body>
    </html>
  );
}