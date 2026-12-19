"use client";

import React from "react";
import { BookOpen, Lightbulb, Sparkles, AlertCircle, CheckCircle2 } from "lucide-react";

interface CaseStudyPanelProps {
  contohKasus?: string[] | string | null;
}

interface ParsedBullet {
  title: string;
  content: string;
  badgeClass: string;
}

interface ParsedCaseStudy {
  scenario: string;
  points: ParsedBullet[];
  note?: string;
}

/**
 * Membulatkan angka berdesimal panjang (misal 15.16308009600945 -> 15.16)
 */
function cleanLongDecimals(str: string): string {
  if (!str) return "";
  return str.replace(/\b(\d+)\.(\d{3,})\b/g, (_match, intPart, decPart) => {
    const num = Number(`0.${decPart}`);
    const rounded = num.toFixed(2);
    if (rounded.startsWith("1")) {
      return `${Number(intPart) + 1}`;
    }
    const dec = rounded.slice(2).replace(/0+$/, "");
    return dec.length > 0 ? `${intPart}.${dec}` : intPart;
  });
}

/**
 * Format markdown bold **teks** atau *teks* menjadi <strong>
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
 * Mengkategorikan poin rekomendasi/analogi agar memiliki badge judul & warna yang jelas
 */
function categorizeBullet(bullet: string): ParsedBullet {
  const cleanRaw = cleanLongDecimals(bullet.replace(/^[-*•\s]+/, "").trim());
  const lower = cleanRaw.toLowerCase();

  // Ekstrak judul jika ada format "Judul: Isi" atau "**Judul**: Isi"
  const colonIdx = cleanRaw.indexOf(":");
  let extractedTitle = "";
  let bodyContent = cleanRaw;

  if (colonIdx > 0 && colonIdx < 50) {
    extractedTitle = cleanRaw
      .substring(0, colonIdx)
      .replace(/\*\*/g, "")
      .replace(/\*/g, "")
      .trim();
    bodyContent = cleanRaw.substring(colonIdx + 1).trim();
  }

  // Sederhanakan kata-kata kaku pada teks lama jika masih ada di database
  bodyContent = bodyContent
    .replace(/^Prioritaskan program pendampingan atau evaluasi bagi data yang berada di bawah nilai rata-rata/i, "Bantu dan beri pendampingan tambahan bagi yang nilainya masih di bawah rata-rata")
    .replace(/Perhatikan disparitas antara nilai terendah \(([^)]+)\) dan tertinggi \(([^)]+)\) untuk memperkecil ketimpangan capaian/i, "Perhatikan jarak antara nilai terendah ($1) dan tertinggi ($2) agar kesenjangan kemampuan kelompok dapat diperkecil");

  // Pemetaan badge warna berdasarkan konten atau judul
  if (
    lower.includes("pendampingan") ||
    lower.includes("bimbingan") ||
    lower.includes("bantuan") ||
    lower.includes("intervensi") ||
    lower.includes("dukungan")
  ) {
    return {
      title: extractedTitle || "Fokus Pendampingan",
      content: bodyContent,
      badgeClass: "bg-[#003BFF] text-white border-black",
    };
  }

  if (
    lower.includes("kesenjangan") ||
    lower.includes("ketimpangan") ||
    lower.includes("konsistensi") ||
    lower.includes("jarak") ||
    lower.includes("prioritas") ||
    lower.includes("fokus")
  ) {
    return {
      title: extractedTitle || "Kurangi Kesenjangan",
      content: bodyContent,
      badgeClass: "bg-[#EBEB00] text-black border-black",
    };
  }

  if (
    lower.includes("bersamaan") ||
    lower.includes("sinergi") ||
    lower.includes("terpadu") ||
    lower.includes("kombinasi")
  ) {
    return {
      title: extractedTitle || "Kembangkan Bersama",
      content: bodyContent,
      badgeClass: "bg-[#003BFF] text-white border-black",
    };
  }

  if (
    lower.includes("deteksi") ||
    lower.includes("cegah") ||
    lower.includes("dini") ||
    lower.includes("waspada") ||
    lower.includes("evaluasi cepat")
  ) {
    return {
      title: extractedTitle || "Deteksi Dini",
      content: bodyContent,
      badgeClass: "bg-[#FF2E2E] text-white border-black",
    };
  }

  if (
    lower.includes("target") ||
    lower.includes("proyeksi") ||
    lower.includes("rencana") ||
    lower.includes("tujuan")
  ) {
    return {
      title: extractedTitle || "Target Capaian",
      content: bodyContent,
      badgeClass: "bg-emerald-600 text-white border-black",
    };
  }

  if (
    lower.includes("praktik") ||
    lower.includes("tiru") ||
    lower.includes("metode") ||
    lower.includes("contoh")
  ) {
    return {
      title: extractedTitle || "Praktik Terbaik",
      content: bodyContent,
      badgeClass: "bg-purple-700 text-white border-black",
    };
  }

  if (
    lower.includes("intersep") ||
    lower.includes("titik potong") ||
    lower.includes("nilai dasar") ||
    lower.includes("tolok ukur awal")
  ) {
    return {
      title: extractedTitle || "Tolok Ukur Awal",
      content: bodyContent,
      badgeClass: "bg-[#003BFF] text-white border-black",
    };
  }

  if (lower.includes("koefisien") || lower.includes("slope") || lower.includes("kenaikan")) {
    return {
      title: extractedTitle || "Tingkat Pengaruh (Slope)",
      content: bodyContent,
      badgeClass: "bg-[#EBEB00] text-black border-black",
    };
  }

  if (lower.includes("r-squared") || lower.includes("r²") || lower.includes("variasi")) {
    return {
      title: extractedTitle || "Daya Proyeksi (R²)",
      content: bodyContent,
      badgeClass: "bg-emerald-600 text-white border-black",
    };
  }

  return {
    title: extractedTitle || "Langkah Aksi",
    content: bodyContent,
    badgeClass: "bg-black text-white border-black",
  };
}

/**
 * Parser cerdas untuk memecah teks rekomendasi menjadi:
 * 1. Skenario temuan data (mudah dipahami)
 * 2. Poin-poin langkah aksi konkret
 * 3. Catatan pengingat praktis
 */
function parseCaseStudyText(rawText: string): ParsedCaseStudy {
  let text = cleanLongDecimals(rawText.trim());
  let note: string | undefined = undefined;

  // Cek apakah ada penutup / catatan pengingat
  const caveatMarkers = [
    "Pengingat Penting:",
    "Pengingat penting:",
    "Peringatan Penting:",
    "Peringatan penting:",
    "Important Reminder:",
    "Important reminder:",
    "Namun, penting diingat",
    "Namun penting diingat",
    "Penting untuk diingat",
    "Catatan penting:",
    "Catatan:",
    "Ingat bahwa",
    "Perlu dicatat bahwa",
    "Sebagai catatan,",
  ];

  for (const marker of caveatMarkers) {
    const idx = text.indexOf(marker);
    if (idx !== -1) {
      const rawNote = text.substring(idx).trim();
      // Bersihkan awalan marker dari teks note
      note = rawNote
        .replace(/^(?:Pengingat Penting|Peringatan Penting|Important Reminder|Catatan Penting|Catatan)\s*:\s*/i, "")
        .trim();
      text = text.substring(0, idx).trim();
      break;
    }
  }

  // Bersihkan teks skenario dari awalan kaku jika ada
  const cleanScenario = (str: string) => {
    return str
      .replace(/^Rekomendasi Aksi Nyata (?:untuk|pada) [^:]+:\s*/i, "")
      .replace(/^Actionable Recommendation (?:for|on) [^:]+:\s*/i, "")
      .replace(/^Nilai rata-rata tercatat di angka ([\d\.]+)\s*\(rentang nilai ([\d\.]+) s\.d\. ([\d\.]+),\s*standar deviasi ([\d\.]+)\)\.?/i, "Sebagian besar nilai berada di sekitar angka $1 (dengan sebaran wajar ±$4 poin, dari rentang $2 sampai $3).")
      .trim();
  };

  // 1. Cek pemisah bullet '-' atau '*'
  if (text.includes(" - ") || text.includes("\n- ") || text.includes("\n* ") || text.includes("; - ")) {
    const firstBulletIdx = text.search(/(\s-\s|\n-\s|\n\*\s|;\s-\s)/);
    if (firstBulletIdx !== -1) {
      const intro = cleanScenario(text.substring(0, firstBulletIdx).trim());
      const rest = text.substring(firstBulletIdx).trim();
      const parts = rest
        .split(/(?:\s-\s|\n-\s|\n\*\s|;\s-\s)/)
        .map((p) => p.trim())
        .filter(Boolean);

      return {
        scenario: intro,
        points: parts.map((bullet) => categorizeBullet(bullet)),
        note,
      };
    }
  }

  // 2. Cek pemisahan baris baru (\n)
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length > 1) {
    return {
      scenario: cleanScenario(lines[0]),
      points: lines.slice(1).map((l) => categorizeBullet(l)),
      note,
    };
  }

  // 3. Jika satu paragraf utuh tanpa bullet, coba pisahkan kalimat
  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)/g);
  if (sentences && sentences.length >= 3) {
    const scenario = cleanScenario(sentences.slice(0, 2).join(" ").trim());
    const remaining = sentences.slice(2).map((s) => s.trim()).filter(Boolean);
    return {
      scenario,
      points: remaining.map((r) => categorizeBullet(r)),
      note,
    };
  }

  return {
    scenario: cleanScenario(text),
    points: [],
    note,
  };
}

export const CaseStudyPanel: React.FC<CaseStudyPanelProps> = ({ contohKasus }) => {
  const hasData =
    Boolean(contohKasus) &&
    (typeof contohKasus === "string" ? contohKasus.trim() !== "" : contohKasus!.length > 0);

  const items = Array.isArray(contohKasus)
    ? contohKasus
    : contohKasus
    ? [contohKasus]
    : [];

  return (
    <div className="border border-black bg-white shadow-[3px_3px_0px_#000000]">
      {/* Header Panel */}
      <div className="bg-[#EFEFEF] border-b border-black px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-black text-white flex items-center justify-center">
            <BookOpen className="w-3.5 h-3.5" />
          </div>
          <span className="font-mono-tech text-xs font-bold text-black uppercase">
            REKOMENDASI AKSI NYATA & IMPLIKASI PRAKTIS
          </span>
        </div>
        <div className="flex items-center gap-1.5 px-2 py-0.5 bg-[#EBEB00] border border-black text-black font-mono-tech text-[10px] font-bold uppercase">
          <Sparkles className="w-3 h-3" />
          <span>BERDASARKAN DATASET ANDA</span>
        </div>
      </div>

      <div className="p-4 md:p-6 space-y-6">
        {!hasData ? (
          <div className="text-center font-mono-tech text-xs text-black/50 py-8 border border-dashed border-black/30">
            Rekomendasi aksi nyata sedang dipersiapkan atau belum tersedia untuk hasil analisis ini.
          </div>
        ) : (
          <div className="space-y-6">
            {items.map((rawItem, idx) => {
              const parsed = parseCaseStudyText(rawItem);

              return (
                <div
                  key={idx}
                  className="border border-black bg-white shadow-[2px_2px_0px_#000000] overflow-hidden"
                >
                  {/* Sub-Header Skenario */}
                  <div className="bg-[#F8FAFC] border-b border-black px-4 py-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 bg-[#EBEB00] border border-black text-black flex items-center justify-center shrink-0">
                        <Lightbulb className="w-3 h-3" />
                      </div>
                      <span className="font-mono-tech text-xs font-bold text-black uppercase">
                        REKOMENDASI #{idx + 1}
                      </span>
                    </div>
                    <span className="font-mono-tech text-[10px] text-black/50 font-bold uppercase hidden sm:inline">
                      SOLUSI & LANGKAH PRAKTIS
                    </span>
                  </div>

                  <div className="p-4 sm:p-5 space-y-4">
                    {/* Temuan Utama Data */}
                    <div className="bg-[#F4F6F9] border border-black/20 p-3.5 sm:p-4">
                      <div className="font-mono-tech text-[10px] font-bold text-black/60 uppercase mb-1 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 bg-[#003BFF] inline-block" />
                        <span>Temuan & Kondisi Data:</span>
                      </div>
                      <p className="font-sans text-sm sm:text-base text-black/90 leading-relaxed font-medium select-text">
                        {formatInlineMarkdown(parsed.scenario)}
                      </p>
                    </div>

                    {/* Poin-Poin Tindakan & Implikasi (Disajikan Rapi dan Terstruktur) */}
                    {parsed.points.length > 0 && (
                      <div className="space-y-2.5">
                        <div className="font-mono-tech text-[10px] font-bold text-black/60 uppercase">
                          Rincian Langkah Aksi & Solusi Praktis:
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {parsed.points.map((pt, pIdx) => (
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

                    {/* Catatan / Peringatan Penting (Jika Ada) */}
                    {parsed.note && (
                      <div className="p-3 bg-[#FFFDE6] border border-black/30 flex items-start gap-2.5 text-xs text-black/85">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <strong className="font-mono-tech uppercase font-bold text-black block mb-0.5">
                            Pengingat Penting:
                          </strong>
                          <span className="font-sans leading-relaxed select-text">{formatInlineMarkdown(parsed.note)}</span>
                        </div>
                      </div>
                    )}

                    {/* Ringkasan Kesimpulan Cepat */}
                    <div className="flex items-center gap-2 pt-1 font-mono-tech text-[11px] text-black/60">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>
                        Rekomendasi ini disusun langsung berdasarkan variabel dan hasil statistik data Anda untuk memandu keputusan nyata di lapangan.
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
