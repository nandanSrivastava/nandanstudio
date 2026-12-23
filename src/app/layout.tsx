import type { Metadata } from "next";
import { Inter, Mukta, Outfit } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mukta = Mukta({ weight: ["400", "500", "700"], subsets: ["devanagari", "latin"], variable: "--font-mukta" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });

export const metadata: Metadata = {
  title: "Nandan Digital Studio",
  description:
    "Hindi wedding card maker and photo editor for print",
  authors: [{ name: "Nandan Digital Studio" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable} ${mukta.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
