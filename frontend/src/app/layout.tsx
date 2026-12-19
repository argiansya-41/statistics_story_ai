import type { Metadata } from "next";
import "./globals.css";
import { IMPACT_BOOT_SCRIPT } from "@/lib/impact";
import { PRELOAD_BOOT_SCRIPT } from "@/lib/preload";

export const metadata: Metadata = {
  title: "Statistics Story AI — Ubah Angka Menjadi Cerita",
  description:
    "Statistics Story AI membaca hasil analisis statistikmu, lalu menjelaskannya dalam narasi terstruktur, grafik otomatis, dan analogi kasus nyata.",
  keywords: [
    "statistik",
    "interpretasi statistik",
    "skripsi",
    "uji t",
    "regresi linear",
    "korelasi",
    "RAG",
    "AI statistik",
    "edutech",
  ],
  authors: [{ name: "Statistics Story AI" }],
  openGraph: {
    title: "Statistics Story AI — Ubah Angka Menjadi Cerita",
    description:
      "Penjelasan statistik berbasis RAG yang akurat, deterministik, dan terpercaya untuk mahasiswa dan akademisi.",
    url: "https://statisticsstory.ai",
    siteName: "Statistics Story AI",
    locale: "id_ID",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Statistics Story AI — Ubah Angka Menjadi Cerita",
    description:
      "Tutup kesenjangan antara menghitung statistik dan menjelaskan hasilnya.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className="scroll-smooth"
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: IMPACT_BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: PRELOAD_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[#000000] text-[#FFFFFF] antialiased selection:bg-[#003BFF] selection:text-white font-sans font-normal">
        {children}
      </body>
    </html>
  );
}
