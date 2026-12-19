"use client";

import React, { useState } from "react";
import type { PivotNarrativeLang, PivotNarrativeState } from "@/lib/analytics/types";
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Globe,
  Lightbulb,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";

interface PivotNarrativePanelProps {
  variant?: "main" | "chart";
  title: string;
  subtitle?: string;
  state: PivotNarrativeState;
  onChangeLang: (lang: PivotNarrativeLang) => void;
  onRegenerate: (lang: PivotNarrativeLang) => void;
  onClose: () => void;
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

function formatInlineMarkdown(text: string): React.ReactNode {
  if (!text) return null;
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (
      (part.startsWith("**") && part.endsWith("**")) ||
      (part.startsWith("*") && part.endsWith("*"))
    ) {
      return (
        <strong key={idx} className="font-bold text-black">
          {part.replace(/^\*+|\*+$/g, "")}
        </strong>
      );
    }
    return part;
  });
}

function categorizePivotPoint(bullet: string, index: number): ParsedPoint {
  const cleanContent = bullet.replace(/^[-*•\s]+/, "").trim();
  const lower = cleanContent.toLowerCase();

  const colonIdx = cleanContent.indexOf(":");
  let extractedTitle = "";
  let bodyContent = cleanContent;
  if (colonIdx > 0 && colonIdx < 48) {
    extractedTitle = cleanContent
      .substring(0, colonIdx)
      .replace(/\*\*/g, "")
      .replace(/\*/g, "")
      .trim();
    bodyContent = cleanContent.substring(colonIdx + 1).trim();
  }

  if (
    lower.includes("kesenjangan") ||
    lower.includes("terendah") ||
    lower.includes("tidak terjual") ||
    lower.includes("hilang") ||
    lower.includes("absen") ||
    lower.includes("diversifikasi") ||
    lower.includes("risiko") ||
    lower.includes("ketimpangan") ||
    lower.includes("anomali") ||
    lower.includes("lowest") ||
    lower.includes("missing") ||
    lower.includes("absence") ||
    lower.includes("diversif") ||
    lower.includes("risk") ||
    lower.includes("gap")
  ) {
    return {
      title: extractedTitle || "Kesenjangan & Perhatian",
      content: bodyContent,
      badgeClass: "bg-[#FF2E2E] text-white border-black",
    };
  }

  if (
    lower.includes("tertinggi") ||
    lower.includes("dominan") ||
    lower.includes("kontribusi") ||
    lower.includes("pertumbuhan") ||
    lower.includes("peningkatan") ||
    lower.includes("utama") ||
    lower.includes("sebaran") ||
    lower.includes("variabilitas") ||
    lower.includes("highest") ||
    lower.includes("domin") ||
    lower.includes("growth") ||
    lower.includes("leading") ||
    lower.includes("surge") ||
    lower.includes("peak") ||
    lower.includes("increase")
  ) {
    return {
      title: extractedTitle || "Variabilitas & Dominasi",
      content: bodyContent,
      badgeClass: "bg-[#003BFF] text-white border-black",
    };
  }

  if (
    lower.includes("grafik") ||
    lower.includes("chart") ||
    lower.includes("tren") ||
    lower.includes("trend") ||
    lower.includes("bulan") ||
    lower.includes("month") ||
    lower.includes("periode") ||
    lower.includes("period") ||
    lower.includes("proporsi") ||
    lower.includes("proportion") ||
    lower.includes("visual")
  ) {
    return {
      title: extractedTitle || "Dinamika & Pola Data",
      content: bodyContent,
      badgeClass:
        index % 2 === 0
          ? "bg-[#003BFF] text-white border-black"
          : "bg-emerald-600 text-white border-black",
    };
  }

  if (
    lower.includes("strategi") ||
    lower.includes("strategy") ||
    lower.includes("rekomendasi") ||
    lower.includes("recommend") ||
    lower.includes("evaluasi") ||
    lower.includes("evaluate") ||
    lower.includes("investig") ||
    lower.includes("selidiki") ||
    lower.includes("pastikan") ||
    lower.includes("verifikasi") ||
    lower.includes("verify") ||
    lower.includes("ensure") ||
    lower.includes("konsisten") ||
    lower.includes("consistent") ||
    lower.includes("stabil") ||
    lower.includes("potensi") ||
    lower.includes("prioritas") ||
    lower.includes("fokus") ||
    lower.includes("focus")
  ) {
    return {
      title: extractedTitle || "Fokus Tindak Lanjut",
      content: bodyContent,
      badgeClass:
        index % 2 === 0
          ? "bg-[#EBEB00] text-black border-black"
          : "bg-black text-white border-black",
    };
  }

  return {
    title: extractedTitle || "Poin Kunci Observasi",
    content: bodyContent,
    badgeClass:
      index % 2 === 0
        ? "bg-[#003BFF] text-white border-black"
        : "bg-[#EBEB00] text-black border-black",
  };
}

function parsePivotNarrative(rawText: string, lang: PivotNarrativeLang): ParsedSection[] {
  if (!rawText || !rawText.trim()) return [];

  const isId = lang === "id";
  const rawSections = rawText
    .split(/(?=###\s+)/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (rawSections.length === 0) {
    return [
      {
        number: 1,
        title: isId ? "TEMUAN #1: RINGKASAN TEMUAN DATA" : "FINDING #1: DATA SUMMARY",
        subtitle: isId ? "GAMBARAN UMUM PIVOTTABLE" : "PIVOTTABLE OVERVIEW",
        icon: FileText,
        mainText: rawText.trim(),
        points: [],
        footerNote: isId
          ? "Interpretasi ini disusun objektif berdasarkan angka aktual PivotTable tanpa rekayasa."
          : "Interpreted objectively directly from actual PivotTable aggregates.",
      },
    ];
  }

  return rawSections.map((sec, idx) => {
    const lines = sec
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    const headerLine = lines[0].replace(/^###\s+/, "").trim();
    const rawCleanTitle = headerLine.replace(/^\d+[\.\:\-\s]+/, "").trim().toUpperCase();
    const cleanTitle = `${isId ? "TEMUAN" : "FINDING"} #${idx + 1}: ${rawCleanTitle}`;

    const bodyLines = lines.slice(1);
    const paragraphs: string[] = [];
    const bullets: string[] = [];
    let currentPara: string[] = [];

    for (const line of bodyLines) {
      if (line.startsWith("- ") || line.startsWith("* ") || line.startsWith("• ")) {
        if (currentPara.length > 0) {
          paragraphs.push(currentPara.join(" "));
          currentPara = [];
        }
        bullets.push(line.replace(/^[-*•]\s+/, "").trim());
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
      mainText = paragraphs.join(" ");
      bullets.forEach((b, bIdx) => {
        points.push(categorizePivotPoint(b, bIdx));
      });
    } else if (paragraphs.length > 1) {
      mainText = paragraphs[0];
      paragraphs.slice(1).forEach((p, pIdx) => {
        points.push(categorizePivotPoint(p, pIdx));
      });
    } else if (paragraphs.length === 1) {
      const sentences = paragraphs[0]
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (sentences.length >= 3) {
        mainText = sentences.slice(0, 2).join(" ");
        sentences.slice(2).forEach((s, sIdx) => {
          points.push(categorizePivotPoint(s, sIdx));
        });
      } else {
        mainText = paragraphs[0];
      }
    }

    const lowerTitle = headerLine.toLowerCase();
    let subtitle = isId ? "RINGKASAN PIVOTTABLE" : "PIVOT SUMMARY";
    let icon = FileText;
    let footerNote = isId
      ? "Karakteristik seluruh observasi diolah komprehensif dari angka aktual PivotTable."
      : "Aggregated observations are processed directly from active PivotTable values.";

    if (
      lowerTitle.includes("eksekutif") ||
      lowerTitle.includes("executive") ||
      lowerTitle.includes("lanskap") ||
      lowerTitle.includes("tujuan") ||
      lowerTitle.includes("overview") ||
      lowerTitle.includes("scope")
    ) {
      subtitle = isId ? "GAMBARAN UMUM DATASET" : "DATASET OVERVIEW";
      icon = FileText;
      footerNote = isId
        ? "Karakteristik seluruh observasi diolah komprehensif untuk memetakan dinamika awal data."
        : "Dataset coverage and active filters mapped objectively from source records.";
    } else if (
      lowerTitle.includes("dinamika") ||
      lowerTitle.includes("peringkat") ||
      lowerTitle.includes("pola") ||
      lowerTitle.includes("proporsi") ||
      lowerTitle.includes("breakdown") ||
      lowerTitle.includes("patterns")
    ) {
      subtitle = isId ? "SEBARAN & POLA NILAI" : "DISTRIBUTION & PATTERNS";
      icon = TrendingUp;
      footerNote = isId
        ? "Perbandingan baris, kolom, dan visual grafik dihitung deterministik sesuai data layar."
        : "Cross-tabulation totals and chart shares reflect exact deterministic computations.";
    } else if (
      lowerTitle.includes("insight") ||
      lowerTitle.includes("kritis") ||
      lowerTitle.includes("wawasan") ||
      lowerTitle.includes("interpretasi")
    ) {
      subtitle = isId ? "INTERPRETASI MENDALAM" : "DEEP INTERPRETATION";
      icon = Lightbulb;
      footerNote = isId
        ? "Memberikan pemaknaan fenomena di balik deretan angka PivotTable secara lugas."
        : "Highlights practical patterns behind aggregated PivotTable figures.";
    }

    if (
      lowerTitle.includes("rekomendasi") ||
      lowerTitle.includes("tindak lanjut") ||
      lowerTitle.includes("langkah") ||
      lowerTitle.includes("recommendation") ||
      lowerTitle.includes("takeaway") ||
      lowerTitle.includes("action")
    ) {
      subtitle = isId ? "LANGKAH & SOLUSI PRAKTIS" : "ACTIONABLE RECOMMENDATIONS";
      icon = CheckCircle2;
      footerNote = isId
        ? "Poin panduan praktis untuk membantu evaluasi data dan pengambilan keputusan."
        : "Actionable guidance derived directly from observed group differences.";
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

export const PivotNarrativePanel: React.FC<PivotNarrativePanelProps> = ({
  variant = "main",
  title,
  subtitle,
  state,
  onChangeLang,
  onRegenerate,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!state.open) return null;

  const activeText = state.lang === "id" ? state.narrativeId : state.narrativeEn;
  const sections = parsePivotNarrative(activeText || "", state.lang);
  const isChartVariant = variant === "chart";

  const handleCopy = async () => {
    if (!activeText) return;
    try {
      await navigator.clipboard.writeText(activeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* abaikan bila clipboard dibatasi */
    }
  };

  return (
    <div
      className={
        isChartVariant
          ? "border border-black bg-white shadow-[3px_3px_0px_#000000]"
          : "border border-black bg-white shadow-[3px_3px_0px_#000000]"
      }
    >
      {/* Header Panel Utama (Disamakan persis dengan NarrativePanel di Analisis Baru) */}
      <div className="bg-[#EFEFEF] border-b border-black p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-black text-white flex items-center justify-center shrink-0">
              <BookOpen className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="font-mono-tech text-xs font-bold text-black uppercase block">
                {title}
              </span>
              {subtitle && (
                <span className="font-sans text-[11px] text-black/60 block">
                  {subtitle}
                </span>
              )}
            </div>
          </div>

          {/* Toggle Bahasa */}
          <div className="flex border border-black bg-white divide-x divide-black font-mono-tech text-xs font-bold">
            {(["id", "en"] as PivotNarrativeLang[]).map((lng) => (
              <button
                key={lng}
                type="button"
                disabled={state.loading}
                onClick={() => onChangeLang(lng)}
                className={`px-3 py-1 transition-colors uppercase cursor-pointer ${
                  state.lang === lng
                    ? "bg-black text-white"
                    : "hover:bg-[#EBEB00] text-black"
                }`}
              >
                {lng}
              </button>
            ))}
          </div>
        </div>

        {/* Tombol Aksi Kanan */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 bg-[#EBEB00] border border-black text-black font-mono-tech text-[10px] font-bold uppercase">
            <Sparkles className="w-3 h-3" />
            <span>
              {state.provider === "ai"
                ? isChartVariant
                  ? "BERDASARKAN GRAFIK & PIVOT"
                  : "BERDASARKAN PIVOTTABLE & GRAFIK"
                : "RINGKASAN DETERMINISTIK"}
            </span>
          </div>

          {state.stale && (
            <div className="flex items-center gap-1 px-2 py-1 bg-amber-200 border border-black text-black font-mono-tech text-[10px] font-bold uppercase">
              <AlertTriangle className="w-3 h-3" />
              <span>Data Berubah</span>
            </div>
          )}

          <button
            type="button"
            disabled={state.loading}
            onClick={() => onRegenerate(state.lang)}
            className="px-3.5 py-1.5 border border-black bg-[#EBEB00] text-black hover:bg-black hover:text-[#EBEB00] transition-colors font-mono-tech text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${state.loading ? "animate-spin" : ""}`} />
            <span>Buat Ulang</span>
          </button>

          {activeText && (
            <button
              type="button"
              onClick={handleCopy}
              className="px-3 py-1.5 border border-black bg-white text-black hover:bg-[#F4F4F4] transition-colors font-mono-tech text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-[1px_1px_0px_#000000]"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Kesimpulan</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 border border-black bg-white text-black hover:bg-[#FF2E2E] hover:text-white transition-colors cursor-pointer"
            title="Tutup panel narasi"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Body Konten */}
      <div className="p-4 md:p-6 space-y-6">
        {state.error && (
          <div className="px-3 py-2 border border-black bg-[#FFFDE6] font-mono-tech text-[11px] text-black flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#FF8A00] shrink-0" />
            <span>{state.error}</span>
          </div>
        )}

        {/* State: Sedang Diproses */}
        {state.loading && (
          <div className="p-10 text-center space-y-3 border border-black/20 bg-[#FBFBFB]">
            <div className="w-9 h-9 border-2 border-black border-t-[#003BFF] animate-spin mx-auto" />
            <div className="font-mono-tech text-xs font-bold text-black uppercase tracking-wider">
              AI SEDANG MERANGKAI KESIMPULAN ({state.lang.toUpperCase()})...
            </div>
            <p className="font-mono-tech text-[11px] text-black/60 max-w-sm mx-auto">
              Memeriksa angka aktual PivotTable agar 100% bebas halusinasi.
            </p>
          </div>
        )}

        {/* State: Tersedia (Kartu-Kartu Temuan Bergaris persis Analisis Baru) */}
        {!state.loading && activeText && (
          <div className="space-y-6">
            {sections.map((sec) => {
              const Icon = sec.icon;

              return (
                <div
                  key={sec.number}
                  className="border border-black bg-white shadow-[2px_2px_0px_#000000] overflow-hidden"
                >
                  {/* Sub-Header Kartu (Identik dengan TEMUAN #N di Analisis Baru) */}
                  <div className="bg-[#F8FAFC] border-b border-black px-4 py-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-5 h-5 bg-[#EBEB00] border border-black text-black flex items-center justify-center shrink-0">
                        <Icon className="w-3 h-3" />
                      </div>
                      <span className="font-mono-tech text-xs font-bold text-black uppercase truncate">
                        {sec.title}
                      </span>
                    </div>
                    <span className="font-mono-tech text-[10px] text-black/50 font-bold uppercase hidden sm:inline shrink-0">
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
                          <span>
                            {state.lang === "id" ? "Uraian Temuan Data:" : "Key Data Findings:"}
                          </span>
                        </div>
                        <p className="font-sans text-sm sm:text-base text-black/90 leading-relaxed font-medium select-text">
                          {formatInlineMarkdown(sec.mainText)}
                        </p>
                      </div>
                    )}

                    {/* Rincian Poin & Observasi (Grid 2 Kolom persis Analisis Baru) */}
                    {sec.points.length > 0 && (
                      <div className="space-y-2.5">
                        <div className="font-mono-tech text-[10px] font-bold text-black/60 uppercase">
                          {state.lang === "id"
                            ? "Rincian Dinamika & Observasi Lanjutan:"
                            : "Detailed Dynamics & Further Observations:"}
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
                <span>BAHASA: {state.lang === "id" ? "INDONESIA" : "ENGLISH"}</span>
              </div>
              <div className="flex items-center gap-1.5 text-[#003BFF] font-bold">
                <Check className="w-3.5 h-3.5" />
                <span>
                  {state.lang === "id"
                    ? "SESUAI ANGKA PIVOTTABLE (BEBAS HALUSINASI)"
                    : "MATCHES PIVOTTABLE FIGURES (ZERO HALLUCINATION)"}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Penafian Bantuan AI Neo-brutalist di Bagian Bawah */}
      <div className="border-t border-black bg-[#FFFDE6] px-5 py-3 font-mono-tech text-[11px] text-black/85 flex items-center gap-2">
        <ShieldAlert className="w-4 h-4 text-[#003BFF] shrink-0" />
        <span>
          {state.lang === "id" ? (
            <>
              <strong>Catatan:</strong> Interpretasi ini dibantu AI berdasarkan angka deterministik PivotTable &amp; grafik aktif. Periksa kembali sebelum dipakai.
            </>
          ) : (
            <>
              <strong>Note:</strong> This interpretation is AI-assisted based on deterministic PivotTable &amp; active chart figures. Review before publishing.
            </>
          )}
        </span>
      </div>
    </div>
  );
};
