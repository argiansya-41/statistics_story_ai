"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mascot } from "@/components/ui/Mascot";
import { StatCards } from "@/components/analysis/StatCards";
import { ChartVisualization } from "@/components/analysis/ChartVisualization";
import { NarrativePanel } from "@/components/analysis/NarrativePanel";
import { CaseStudyPanel } from "@/components/analysis/CaseStudyPanel";
import { ProcessingPipeline } from "@/components/analysis/ProcessingPipeline";
import type { AnalysisRecord } from "@/lib/types/analysis";
import {
  Play,
  Bookmark,
  CheckCircle2,
  Copy,
  PlusCircle,
  BarChart2,
  PieChart,
  BookOpen,
  Lightbulb,
  Check,
} from "lucide-react";

interface ResultStepProps {
  analysis: AnalysisRecord;
  isDemoMode: boolean;
  onRun: () => Promise<void>;
  onSaveToHistory: () => Promise<void>;
  onRequestNarrative: (lang: "id" | "en") => Promise<void>;
  isSaving: boolean;
  isRunning: boolean;
  isRequestingNarrative: boolean;
}

export const ResultStep: React.FC<ResultStepProps> = ({
  analysis,
  isDemoMode,
  onRun,
  onSaveToHistory,
  onRequestNarrative,
  isSaving,
  isRunning,
  isRequestingNarrative,
}) => {
  const [activeTab, setActiveTab] = useState<"angka" | "grafik" | "kesimpulan" | "rekomendasi">("angka");
  const [selectedLang, setSelectedLang] = useState<"id" | "en">("id");
  const [copyToast, setCopyToast] = useState(false);

  const currentNarrative = analysis.narasi ? analysis.narasi[selectedLang] : null;

  const handleCopyNarrative = async () => {
    if (!currentNarrative) return;
    try {
      await navigator.clipboard.writeText(currentNarrative);
      setCopyToast(true);
      setTimeout(() => setCopyToast(false), 3000);
    } catch {
      /* abaikan */
    }
  };

  const isDraf = analysis.status === "draf";
  const hasResults = Boolean(analysis.hasil);

  return (
    <div className="space-y-6">
      {/* Toast Salin Narasi */}
      {copyToast && (
        <div
          role="status"
          aria-live="polite"
          className="border-2 border-black bg-[#EBEB00] text-black px-4 py-2 font-mono-tech text-xs font-bold flex items-center justify-between shadow-[3px_3px_0px_#000000] animate-in fade-in slide-in-from-top-1"
        >
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-[#003BFF]" />
            <span>Teks narasi interpretasi berhasil disalin ke papan klip!</span>
          </div>
        </div>
      )}

      {/* =========================================================================
          STATE: SIAP DIJALANKAN (STATUS DRAF)
         ========================================================================= */}
      {isDraf && (
        <div className="border border-black bg-white p-8 md:p-12 text-center space-y-6 shadow-[6px_6px_0px_#000000]">
          <div className="flex items-center justify-center gap-4">
            <Mascot character="quin" pose="charge" face="happy" className="w-16 h-16" interactive />
            <Mascot character="mu" pose="read" face="smile" className="w-16 h-16" interactive />
            <Mascot character="sigi" pose="point" face="wow" className="w-16 h-16" interactive />
          </div>

          <div className="max-w-xl mx-auto space-y-2">
            <span className="font-mono-tech text-xs font-bold text-[#003BFF] uppercase tracking-wider">
              DATASET & KONFIGURASI VALID
            </span>
            <h2 className="font-display text-2xl md:text-3xl font-normal text-black">
              Siap Menjalankan Pengujian Statistik
            </h2>
            <p className="font-sans text-xs md:text-sm text-black/70 leading-relaxed">
              Tekan tombol di bawah untuk menghitung angka deterministik SciPy, membuat grafik SVG piksel, dan menjalankan orkestrasi narasi akademis.
            </p>
          </div>

          {/* Ringkasan Konfigurasi Sebelum Dijalankan */}
          <div className="border border-black bg-[#FBFBFB] p-4 max-w-md mx-auto text-left font-mono-tech text-xs space-y-1.5">
            <div>
              Jenis Analisis: <strong className="uppercase text-black">{analysis.jenis_analisis.replace("_", " ")}</strong>
            </div>
            <div>
              Dataset: <strong>{analysis.nama_sesi}</strong> ({analysis.dataset_input?.total_baris || 0} baris)
            </div>
            <div>
              Status: <span className="px-1.5 py-0.2 bg-[#EBEB00] font-bold border border-black uppercase text-[10px]">DRAF</span>
            </div>
          </div>

          <div>
            <button
              type="button"
              disabled={isRunning}
              onClick={onRun}
              className="px-10 py-4 bg-[#EBEB00] text-black font-mono-tech text-sm font-bold border-2 border-black hover:bg-black hover:text-[#EBEB00] transition-colors inline-flex items-center gap-3 shadow-[6px_6px_0px_#003BFF] cursor-pointer disabled:opacity-50"
            >
              <Play className={`w-5 h-5 fill-current ${isRunning ? "animate-spin" : ""}`} />
              <span>{isRunning ? "Memproses Kalkulasi..." : "JALANKAN ANALISIS SEKARANG"}</span>
            </button>
          </div>
        </div>
      )}

      {/* =========================================================================
          JALUR PEMROSESAN BERMASKOT (QUIN, MU, SIGI) SAAT DIPROSES / HASIL
         ========================================================================= */}
      {!isDraf && (
        <ProcessingPipeline
          status={analysis.status}
          onRetryNarrative={() => onRequestNarrative(selectedLang)}
          isRetrying={isRequestingNarrative}
        />
      )}

      {/* =========================================================================
          BAGIAN HASIL: TAB ANGKA, GRAFIK, NARASI, CONTOH KASUS DENGAN BLOK GESER
         ========================================================================= */}
      {hasResults && (
        <div className="space-y-6">
          {/* Rel Tab Hasil dengan 4 Tab Utama: Angka, Grafik, Kesimpulan, Rekomendasi */}
          <div
            role="tablist"
            aria-label="Bagian Hasil Analisis"
            className="relative grid grid-cols-2 md:grid-cols-4 border-2 border-black bg-white shadow-[4px_4px_0px_#000000]"
          >
            {[
              { id: "angka", label: "01. ANGKA STATISTIK", icon: BarChart2 },
              { id: "grafik", label: "02. VISUALISASI GRAFIK", icon: PieChart },
              { id: "kesimpulan", label: "03. RINGKASAN & KESIMPULAN", icon: BookOpen },
              { id: "rekomendasi", label: "04. REKOMENDASI AKSI", icon: Lightbulb },
            ].map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center justify-center gap-2 py-3.5 px-4 font-mono-tech text-xs font-bold tracking-wider transition-colors border-r border-b md:border-b-0 border-black last:border-r-0 ${
                    isSelected ? "bg-black text-white" : "text-black hover:bg-[#EBEB00]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* KONTEN TAB 1: ANGKA STATISTIK (FR-07 S.D. FR-10) */}
          {activeTab === "angka" && (
            <div className="space-y-4">
              {/* Penjelasan Fungsi & Hubungan dengan Dataset */}
              <div className="border border-black bg-[#F8FAFC] p-4 flex items-start gap-3 shadow-[3px_3px_0px_#000000]">
                <div className="w-8 h-8 bg-black text-white flex items-center justify-center shrink-0">
                  <BarChart2 className="w-4 h-4 text-[#EBEB00]" />
                </div>
                <div className="space-y-1">
                  <div className="font-mono-tech text-xs font-bold text-black uppercase">
                    UNTUK APA TAB ANGKA STATISTIK INI?
                  </div>
                  <p className="font-sans text-xs text-black/80 leading-relaxed">
                    Tab ini menyajikan <strong>hasil hitung pasti (deterministik)</strong> dari dataset yang Anda masukkan menggunakan rumus baku statistik (tanpa rekayasa AI). Angka-angka inilah yang menjadi rujukan utama untuk membuktikan fakta data secara ilmiah, sebelum divisualisasikan dan diceritakan ke dalam narasi laporan.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between font-mono-tech text-xs text-black/60">
                <span>OUTPUT ANGKA DETERMINISTIK (SCIPY 1.13 EQUIVALENT)</span>
                <span className="text-[#003BFF] font-bold">α = 0.05 SIGNIFIKANSI</span>
              </div>
              <StatCards jenisAnalisis={analysis.jenis_analisis} hasil={analysis.hasil} />
            </div>
          )}

          {/* KONTEN TAB 2: VISUALISASI GRAFIK STATISTIK (FR-13) */}
          {activeTab === "grafik" && (
            <div className="space-y-4">
              {/* Penjelasan Fungsi & Hubungan dengan Dataset */}
              <div className="border border-black bg-[#F0F5FF] p-4 flex items-start gap-3 shadow-[3px_3px_0px_#000000]">
                <div className="w-8 h-8 bg-[#003BFF] text-white flex items-center justify-center shrink-0">
                  <PieChart className="w-4 h-4 text-white" />
                </div>
                <div className="space-y-1">
                  <div className="font-mono-tech text-xs font-bold text-black uppercase">
                    UNTUK APA VISUALISASI GRAFIK INI & BAGAIMANA HUBUNGANNYA DENGAN DATASET ANDA?
                  </div>
                  <p className="font-sans text-xs text-black/80 leading-relaxed">
                    Grafik ini memetakan seluruh baris data mentah yang Anda masukkan ke dalam bentuk visual grafis (seperti <em>Histogram Distribusi Frekuensi</em> atau <em>Scatter Plot Sebaran</em>). 
                    <strong> Hubungannya dengan hasil analisis:</strong> Visualisasi memudahkan mata Anda melihat pola sebaran data dalam sekejap—misalnya apakah sebagian besar nilai berkumpul di sekitar rata-rata (membentuk lonceng normal), apakah ada nilai ekstrem yang menyendiri (outlier), atau ke mana arah tren hubungan data—sehingga jauh lebih mudah dipresentasikan dibanding hanya melihat deretan angka.
                  </p>
                </div>
              </div>

              <ChartVisualization visualisasi={analysis.visualisasi} />
            </div>
          )}

          {/* KONTEN TAB 3: RINGKASAN & KESIMPULAN */}
          {activeTab === "kesimpulan" && (
            <div className="space-y-4">
              {/* Penjelasan Fungsi & Hubungan dengan Dataset */}
              <div className="border border-black bg-[#FFFBEB] p-4 flex items-start gap-3 shadow-[3px_3px_0px_#000000]">
                <div className="w-8 h-8 bg-[#EBEB00] border border-black text-black flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4 text-black" />
                </div>
                <div className="space-y-1">
                  <div className="font-mono-tech text-xs font-bold text-black uppercase">
                    UNTUK APA TAB RINGKASAN & KESIMPULAN INI?
                  </div>
                  <p className="font-sans text-xs text-black/80 leading-relaxed">
                    Tab ini menerjemahkan deretan angka kalkulasi menjadi <strong>penjelasan naratif yang mengalir dan mudah dipahami</strong>. AI membaca angka pasti pada Tab 01 dan merangkainya dengan <em>guardrail numerik ketat</em> agar 100% konsisten dengan data asli Anda tanpa halusinasi angka. Anda dapat langsung menggunakannya sebagai materi laporan, bahan evaluasi kerja, presentasi, maupun riset.
                  </p>
                </div>
              </div>

              {/* Panel Narasi Kesimpulan dengan Gaya Neo-Brutalist Terstruktur (Sama seperti Tab 4) */}
              <NarrativePanel
                narrative={currentNarrative}
                selectedLang={selectedLang}
                onChangeLang={(lang) => {
                  setSelectedLang(lang);
                  if (!analysis.narasi?.[lang]) {
                    onRequestNarrative(lang);
                  }
                }}
                onRefresh={() => onRequestNarrative(selectedLang)}
                onCopy={handleCopyNarrative}
                isRefreshing={isRequestingNarrative}
                status={analysis.status}
                isDemoMode={isDemoMode}
              />
            </div>
          )}

          {/* KONTEN TAB 4: REKOMENDASI AKSI NYATA TERPISAH */}
          {activeTab === "rekomendasi" && (
            <div className="space-y-4">
              {/* Penjelasan Fungsi & Hubungan dengan Dataset */}
              <div className="border border-black bg-[#F0FDF4] p-4 flex items-start gap-3 shadow-[3px_3px_0px_#000000]">
                <div className="w-8 h-8 bg-[#00D084] border border-black text-black flex items-center justify-center shrink-0">
                  <Lightbulb className="w-4 h-4 text-black" />
                </div>
                <div className="space-y-1">
                  <div className="font-mono-tech text-xs font-bold text-black uppercase">
                    UNTUK APA TAB REKOMENDASI AKSI INI & BAGAIMANA HUBUNGANNYA DENGAN DATASET ANDA?
                  </div>
                  <p className="font-sans text-xs text-black/80 leading-relaxed">
                    Tab ini menjawab pertanyaan: <em>&ldquo;Setelah melihat hasil angka ini, langkah konkret apa yang harus dilakukan?&rdquo;</em>. Sistem menyajikan <strong>rekomendasi aksi nyata, strategi intervensi, dan fokus prioritas</strong> yang relevan langsung dengan variabel data Anda untuk memandu pengambilan keputusan nyata di lapangan.
                  </p>
                </div>
              </div>

              <CaseStudyPanel contohKasus={analysis.contoh_kasus} />
            </div>
          )}

          {/* =========================================================================
              AKSI BAWAH: SIMPAN KE RIWAYAT (FR-16), SALIN NARASI, ANALISIS BARU
             ========================================================================= */}
          <div className="border border-black bg-white p-5 flex flex-wrap items-center justify-between gap-4 shadow-[4px_4px_0px_#000000]">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={isSaving || analysis.disimpan}
                onClick={onSaveToHistory}
                className={`px-5 py-2.5 font-mono-tech text-xs font-bold border transition-colors flex items-center gap-2 shadow-[2px_2px_0px_#000000] ${
                  analysis.disimpan
                    ? "bg-[#00D084] text-black border-black cursor-default"
                    : "bg-[#EBEB00] text-black border-black hover:bg-black hover:text-[#EBEB00]"
                }`}
              >
                {analysis.disimpan ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-black" />
                    <span>Tersimpan di Riwayat</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-4 h-4" />
                    <span>{isSaving ? "Menyimpan..." : "Simpan ke Riwayat"}</span>
                  </>
                )}
              </button>

              {currentNarrative && (
                <button
                  type="button"
                  onClick={handleCopyNarrative}
                  className="px-4 py-2.5 border border-black bg-white hover:bg-[#F4F4F4] transition-colors font-mono-tech text-xs font-bold flex items-center gap-2"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Kesimpulan</span>
                </button>
              )}
            </div>

            <Link
              href="/analisis/baru"
              className="px-5 py-2.5 bg-black text-white hover:bg-[#003BFF] transition-colors font-mono-tech text-xs font-bold flex items-center gap-2 shadow-[2px_2px_0px_#000000]"
            >
              <PlusCircle className="w-4 h-4 text-[#EBEB00]" />
              <span>Analisis Baru</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
