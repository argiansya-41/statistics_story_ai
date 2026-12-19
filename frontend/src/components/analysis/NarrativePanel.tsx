"use client";

import React from "react";
import { Mascot } from "@/components/ui/Mascot";
import {
  BookOpen,
  FileText,
  TrendingUp,
  Lightbulb,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  Copy,
  Globe,
  Check,
  ShieldAlert,
} from "lucide-react";

interface NarrativePanelProps {
  narrative: string | null;
  selectedLang: "id" | "en";
  onChangeLang: (lang: "id" | "en") => void;
  onRefresh: () => void;
  onCopy: () => void;
  isRefreshing: boolean;
  status: string;
  isDemoMode?: boolean;
}

interface ParsedPoint {
  title: string;
  badgeClass: string;
  content: string;
}

interface ParsedSection {
  number: number;
  title: string;
  subtitle: string;
  icon: typeof FileText;
  mainText: string;
  points: ParsedPoint[];
  footerNote: string;
}

/**
 * Format teks dengan mengubah format markdown bold *teks* atau **teks** menjadi <strong>
 */
function formatInlineMarkdown(text: string): React.ReactNode {
  if (!text) return null;
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (
      (part.startsWith("**") && part.endsWith("**")) ||
      (part.startsWith("*") && part.endsWith("*"))
    ) {
      const clean = part.replace(/^\*+|\*+$/g, "");
      return (
        <strong key={i} className="font-bold text-black">
          {clean}
        </strong>
      );
    }
    return part;
  });
}

/**
 * Mengkategorikan bullet point / poin narasi menjadi badge bergaris neo-brutalist
 */
function categorizeBullet(bullet: string): ParsedPoint {
  const lower = bullet.toLowerCase();
  const cleanContent = bullet.replace(/^[-*•\s]+/, "").trim();

  // Deteksi format judul seperti "Judul: Isi" atau "**Judul**: Isi"
  const colonIdx = cleanContent.indexOf(":");
  let extractedTitle = "";
  let bodyContent = cleanContent;
  if (colonIdx > 0 && colonIdx < 45) {
    extractedTitle = cleanContent
      .substring(0, colonIdx)
      .replace(/\*\*/g, "")
      .replace(/\*/g, "")
      .trim();
    bodyContent = cleanContent.substring(colonIdx + 1).trim();
  }

  if (
    lower.includes("outlier") ||
    lower.includes("titik ekstrem") ||
    lower.includes("pencilan")
  ) {
    return {
      title: extractedTitle || "Pemeriksaan Outlier",
      content: bodyContent,
      badgeClass: "bg-[#FF2E2E] text-white border-black",
    };
  }
  if (
    lower.includes("segmentasi") ||
    lower.includes("klaster") ||
    lower.includes("sub-populasi")
  ) {
    return {
      title: extractedTitle || "Segmentasi Data",
      content: bodyContent,
      badgeClass: "bg-[#003BFF] text-white border-black",
    };
  }
  if (
    lower.includes("kausalitas") ||
    lower.includes("sebab-akibat") ||
    lower.includes("perancu")
  ) {
    return {
      title: extractedTitle || "Waspada Kausalitas",
      content: bodyContent,
      badgeClass: "bg-purple-700 text-white border-black",
    };
  }
  if (
    lower.includes("regresi") ||
    lower.includes("pemodelan") ||
    lower.includes("proyeksi") ||
    lower.includes("target")
  ) {
    return {
      title: extractedTitle || "Daya Proyeksi Model",
      content: bodyContent,
      badgeClass: "bg-emerald-600 text-white border-black",
    };
  }
  if (
    lower.includes("scatter") ||
    lower.includes("grafik") ||
    lower.includes("visualisasi") ||
    lower.includes("sebaran")
  ) {
    return {
      title: extractedTitle || "Inspeksi Visual Sebaran",
      content: bodyContent,
      badgeClass: "bg-[#003BFF] text-white border-black",
    };
  }
  if (
    lower.includes("ekstrapolasi") ||
    lower.includes("residual") ||
    lower.includes("asumsi")
  ) {
    return {
      title: extractedTitle || "Diagnostik Model",
      content: bodyContent,
      badgeClass: "bg-amber-600 text-white border-black",
    };
  }
  if (
    lower.includes("intervensi") ||
    lower.includes("rekomendasi") ||
    lower.includes("langkah") ||
    lower.includes("kebijakan")
  ) {
    return {
      title: extractedTitle || "Langkah Rekomendasi",
      content: bodyContent,
      badgeClass: "bg-[#003BFF] text-white border-black",
    };
  }
  if (
    lower.includes("prioritas") ||
    lower.includes("fokus") ||
    lower.includes("evaluasi") ||
    lower.includes("konsistensi")
  ) {
    return {
      title: extractedTitle || "Fokus Prioritas",
      content: bodyContent,
      badgeClass: "bg-[#EBEB00] text-black border-black",
    };
  }
  if (
    lower.includes("variabilitas") ||
    lower.includes("deviasi") ||
    lower.includes("rentang") ||
    lower.includes("fluktuasi") ||
    lower.includes("heterogenitas")
  ) {
    return {
      title: extractedTitle || "Variabilitas & Sebaran",
      content: bodyContent,
      badgeClass: "bg-[#003BFF] text-white border-black",
    };
  }
  if (
    lower.includes("mean") ||
    lower.includes("median") ||
    lower.includes("modus") ||
    lower.includes("simetri") ||
    lower.includes("pemusatan")
  ) {
    return {
      title: extractedTitle || "Ukuran Pemusatan",
      content: bodyContent,
      badgeClass: "bg-emerald-600 text-white border-black",
    };
  }
  if (
    lower.includes("karakteristik") ||
    lower.includes("observasi") ||
    lower.includes("baris") ||
    lower.includes("sampel") ||
    lower.includes("empiris")
  ) {
    return {
      title: extractedTitle || "Karakteristik Sampel",
      content: bodyContent,
      badgeClass: "bg-black text-white border-black",
    };
  }

  return {
    title: extractedTitle || "Poin Kunci Observasi",
    content: bodyContent,
    badgeClass: "bg-[#EBEB00] text-black border-black",
  };
}

/**
 * Parser cerdas untuk memecah teks narasi menjadi kartu-kartu terstruktur persis gaya Tab 4
 */
function parseNarrative(rawText: string): ParsedSection[] {
  if (!rawText || !rawText.trim()) return [];

  // Pecah berdasarkan heading markdown "### "
  const rawSections = rawText
    .split(/(?=###\s+)/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (rawSections.length === 0) {
    return [
      {
        number: 1,
        title: "TEMUAN #1: RINGKASAN TEMUAN DATA",
        subtitle: "GAMBARAN UMUM DATASET",
        icon: FileText,
        mainText: rawText.trim(),
        points: [],
        footerNote:
          "Interpretasi ini disusun secara objektif berdasarkan angka resmi kalkulasi tanpa rekayasa.",
      },
    ];
  }

  return rawSections.map((sec, idx) => {
    const lines = sec
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    // Ambil baris pertama sebagai judul (bersihkan awalan '### ')
    const headerLine = lines[0].replace(/^###\s+/, "").trim();
    // Bersihkan angka prefix di depan judul jika ada (e.g. "1. Ringkasan Eksekutif..." -> "RINGKASAN EKSEKUTIF...")
    const rawCleanTitle = headerLine.replace(/^\d+[\.\:\-\s]+/, "").trim().toUpperCase();
    const cleanTitle = `TEMUAN #${idx + 1}: ${rawCleanTitle}`;

    const bodyLines = lines.slice(1);

    const paragraphs: string[] = [];
    const bullets: string[] = [];
    let currentPara: string[] = [];

    for (const line of bodyLines) {
      if (line.startsWith("- ") || line.startsWith("* ")) {
        if (currentPara.length > 0) {
          paragraphs.push(currentPara.join(" "));
          currentPara = [];
        }
        bullets.push(line.replace(/^[-*]\s+/, "").trim());
      } else {
        currentPara.push(line);
      }
    }
    if (currentPara.length > 0) {
      paragraphs.push(currentPara.join(" "));
    }

    let mainText = "";
    const points: ParsedPoint[] = [];

    if (bullets.length > 0) {
      // Jika memiliki bullet point (seperti di bagian rekomendasi / kesimpulan)
      mainText = paragraphs.join(" ");
      for (const b of bullets) {
        points.push(categorizeBullet(b));
      }
    } else if (paragraphs.length > 1) {
      // Jika memiliki beberapa paragraf, jadikan paragraf 1 sebagai temuan utama,
      // dan paragraf sisanya sebagai kartu poin terstruktur
      mainText = paragraphs[0];
      for (const p of paragraphs.slice(1)) {
        points.push(categorizeBullet(p));
      }
    } else if (paragraphs.length === 1) {
      // Jika hanya ada 1 paragraf utuh, pecah secara cerdas berdasarkan kalimat
      const sentences = paragraphs[0]
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter(Boolean);

      if (sentences.length >= 3) {
        // Kalimat 1-2 sebagai Temuan Utama, kalimat sisanya sebagai kartu observasi
        mainText = sentences.slice(0, 2).join(" ");
        for (const s of sentences.slice(2)) {
          points.push(categorizeBullet(s));
        }
      } else {
        mainText = paragraphs[0];
      }
    }

    // Tentukan subtitle, icon, dan footer note berdasarkan konteks judul
    const lowerTitle = headerLine.toLowerCase();
    let subtitle = "RINGKASAN ANALISIS";
    let icon = FileText;
    let footerNote =
      "Interpretasi empiris ini disusun langsung dari data mentah Anda tanpa rekayasa angka.";

    if (
      lowerTitle.includes("eksekutif") ||
      lowerTitle.includes("lanskap") ||
      lowerTitle.includes("konteks") ||
      lowerTitle.includes("tujuan")
    ) {
      subtitle = "GAMBARAN UMUM DATASET";
      icon = FileText;
      footerNote =
        "Karakteristik seluruh observasi diolah komprehensif untuk memetakan dinamika awal data.";
    } else if (
      lowerTitle.includes("sintesis") ||
      lowerTitle.includes("distribusi") ||
      lowerTitle.includes("arah") ||
      lowerTitle.includes("persamaan") ||
      lowerTitle.includes("perbedaan")
    ) {
      subtitle = "SEBARAN & POLA NILAI";
      icon = TrendingUp;
      footerNote =
        "Perilaku sebaran dan hubungan dihitung menggunakan formula deterministik baku.";
    } else if (
      lowerTitle.includes("wawasan") ||
      lowerTitle.includes("kritis") ||
      lowerTitle.includes("tersembunyi") ||
      lowerTitle.includes("kausalitas") ||
      lowerTitle.includes("makna")
    ) {
      subtitle = "INTERPRETASI MENDALAM";
      icon = Lightbulb;
      footerNote =
        "Memberikan pemaknaan fenomena di balik deretan angka matematis secara lugas.";
    } else if (
      lowerTitle.includes("rekomendasi") ||
      lowerTitle.includes("implikasi") ||
      lowerTitle.includes("langkah") ||
      lowerTitle.includes("catatan")
    ) {
      subtitle = "LANGKAH & SOLUSI PRAKTIS";
      icon = CheckCircle2;
      footerNote =
        "Poin panduan metodologis untuk membantu penyusunan laporan atau keputusan lapangan.";
    }

    return {
      number: idx + 1,
      title: cleanTitle,
      subtitle,
      icon,
      mainText,
      points,
      footerNote,
    };
  });
}

export const NarrativePanel: React.FC<NarrativePanelProps> = ({
  narrative,
  selectedLang,
  onChangeLang,
  onRefresh,
  onCopy,
  isRefreshing,
  status,
  isDemoMode,
}) => {
  const sections = parseNarrative(narrative || "");

  return (
    <div className="border border-black bg-white shadow-[3px_3px_0px_#000000]">
      {/* Header Panel Utama (Sama persis dengan Tab 4) */}
      <div className="bg-[#EFEFEF] border-b border-black p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-black text-white flex items-center justify-center">
              <BookOpen className="w-3.5 h-3.5" />
            </div>
            <span className="font-mono-tech text-xs font-bold text-black uppercase">
              RINGKASAN TEMUAN & KESIMPULAN
            </span>
          </div>

          {/* Toggle Bahasa */}
          <div className="flex border border-black bg-white divide-x divide-black font-mono-tech text-xs font-bold">
            <button
              type="button"
              onClick={() => onChangeLang("id")}
              className={`px-3 py-1 transition-colors cursor-pointer ${
                selectedLang === "id"
                  ? "bg-black text-white"
                  : "hover:bg-[#EBEB00] text-black"
              }`}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => onChangeLang("en")}
              className={`px-3 py-1 transition-colors cursor-pointer ${
                selectedLang === "en"
                  ? "bg-black text-white"
                  : "hover:bg-[#EBEB00] text-black"
              }`}
            >
              EN
            </button>
          </div>
        </div>

        {/* Tombol Aksi Kanan */}
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 bg-[#EBEB00] border border-black text-black font-mono-tech text-[10px] font-bold uppercase">
            <Sparkles className="w-3 h-3" />
            <span>BERDASARKAN DATASET ANDA</span>
          </div>

          <button
            type="button"
            disabled={isRefreshing || status === "diproses"}
            onClick={onRefresh}
            className="px-3.5 py-1.5 border border-black bg-[#EBEB00] text-black hover:bg-black hover:text-[#EBEB00] transition-colors font-mono-tech text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`}
            />
            <span>Buat Ulang</span>
          </button>

          {narrative && (
            <button
              type="button"
              onClick={onCopy}
              className="px-3 py-1.5 border border-black bg-white text-black hover:bg-[#F4F4F4] transition-colors font-mono-tech text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-[1px_1px_0px_#000000]"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Salin Kesimpulan</span>
            </button>
          )}
        </div>
      </div>

      {/* Body Konten */}
      <div className="p-4 md:p-6 space-y-6">
        {/* State: Belum ada narasi */}
        {!narrative && status !== "diproses" && (
          <div className="p-10 text-center border border-dashed border-black/30 bg-[#FBFBFB] space-y-4">
            <Mascot character="mu" pose="point" face="think" className="w-16 h-16 mx-auto" />
            <div className="font-mono-tech text-xs font-bold text-black uppercase">
              Kesimpulan untuk bahasa {selectedLang.toUpperCase()} belum dibuat.
            </div>
            <button
              type="button"
              onClick={() => onChangeLang(selectedLang)}
              className="px-6 py-2.5 bg-black text-white font-mono-tech text-xs font-bold hover:bg-[#003BFF] transition-colors shadow-[2px_2px_0px_#000000] cursor-pointer"
            >
              Buat Kesimpulan Sekarang
            </button>
          </div>
        )}

        {/* State: Sedang Diproses */}
        {status === "diproses" && (
          <div className="p-12 text-center space-y-3 border border-black/20 bg-[#FBFBFB]">
            <div className="w-9 h-9 border-2 border-black border-t-[#003BFF] animate-spin mx-auto" />
            <div className="font-mono-tech text-xs font-bold text-black uppercase tracking-wider">
              AI SEDANG MERANGKAI KESIMPULAN ({selectedLang.toUpperCase()})...
            </div>
            <p className="font-mono-tech text-[11px] text-black/60 max-w-sm mx-auto">
              Memeriksa guardrail numerik terhadap angka resmi kalkulasi agar 100% bebas halusinasi.
            </p>
          </div>
        )}

        {/* State: Tersedia (Tampil dalam Kartu-Kartu Bergaris persis Tab 4) */}
        {narrative && status !== "diproses" && (
          <div className="space-y-6">
            {isDemoMode && (
              <div className="px-3 py-1.5 border border-black bg-[#EBEB00] font-mono-tech text-[10px] font-bold text-black tracking-wider w-fit">
                MODE DEMO: TEKS DARI TEMPLAT DETERMINISTIK
              </div>
            )}

            {sections.map((sec) => {
              const Icon = sec.icon;

              return (
                <div
                  key={sec.number}
                  className="border border-black bg-white shadow-[2px_2px_0px_#000000] overflow-hidden"
                >
                  {/* Sub-Header Kartu (Identik dengan REKOMENDASI #1 di Tab 4) */}
                  <div className="bg-[#F8FAFC] border-b border-black px-4 py-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 bg-[#EBEB00] border border-black text-black flex items-center justify-center shrink-0">
                        <Icon className="w-3 h-3" />
                      </div>
                      <span className="font-mono-tech text-xs font-bold text-black uppercase">
                        {sec.title}
                      </span>
                    </div>
                    <span className="font-mono-tech text-[10px] text-black/50 font-bold uppercase hidden sm:inline">
                      {sec.subtitle}
                    </span>
                  </div>

                  {/* Isi Kartu */}
                  <div className="p-4 sm:p-5 space-y-4">
                    {/* Kotak Temuan Utama */}
                    {sec.mainText && (
                      <div className="bg-[#F4F6F9] border border-black/20 p-3.5 sm:p-4">
                        <div className="font-mono-tech text-[10px] font-bold text-black/60 uppercase mb-1.5 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 bg-[#003BFF] inline-block" />
                          <span>Uraian Temuan Data:</span>
                        </div>
                        <p className="font-sans text-sm sm:text-base text-black/90 leading-relaxed font-medium select-text">
                          {formatInlineMarkdown(sec.mainText)}
                        </p>
                      </div>
                    )}

                    {/* Rincian Poin & Observasi (Grid 2 Kolom persis Tab 4) */}
                    {sec.points.length > 0 && (
                      <div className="space-y-2.5">
                        <div className="font-mono-tech text-[10px] font-bold text-black/60 uppercase">
                          Rincian Dinamika & Observasi Lanjutan:
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {sec.points.map((pt, pIdx) => (
                            <div
                              key={pIdx}
                              className="p-3 bg-white border border-black/30 space-y-1.5 shadow-[1px_1px_0px_#000000]/10 flex flex-col justify-start"
                            >
                              <div className="flex items-center gap-2">
                                <span
                                  className={`inline-block px-2 py-0.5 font-mono-tech text-[9px] font-bold uppercase border ${pt.badgeClass}`}
                                >
                                  {pt.title}
                                </span>
                              </div>
                              <p className="font-sans text-xs sm:text-sm text-black/85 leading-relaxed select-text">
                                {formatInlineMarkdown(pt.content)}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Catatan Kaki Kartu dengan Centang Hijau */}
                    <div className="flex items-center gap-2 pt-1 font-mono-tech text-[11px] text-black/60">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{sec.footerNote}</span>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Status Guardrail Numerik */}
            <div className="border-t border-black/10 pt-4 flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[10px] text-black/50">
              <div className="flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                <span>
                  BAHASA: {selectedLang === "id" ? "INDONESIA" : "ENGLISH"}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[#003BFF] font-bold">
                <Check className="w-3.5 h-3.5" />
                <span>SESUAI ANGKA DETERMINISTIK (BEBAS HALUSINASI)</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Penafian Bantuan AI Neo-brutalist di Bagian Bawah */}
      <div className="border-t border-black bg-[#FFFDE6] px-5 py-3 font-mono-tech text-[11px] text-black/85 flex items-center gap-2">
        <ShieldAlert className="w-4 h-4 text-[#003BFF] shrink-0" />
        <span>
          <strong>Catatan:</strong> Interpretasi ini dibantu AI berdasarkan angka deterministik kalkulasi. Periksa kembali sebelum dipakai.
        </span>
      </div>
    </div>
  );
};
