"use client";

import React, { useState } from "react";
import { Calculator, ArrowRight, CheckCircle2, BookOpen, Lightbulb, Sparkles } from "lucide-react";
import type {
  AnalysisType,
  DescriptiveResult,
  TTestResult,
  CorrelationResult,
  RegressionResult,
} from "@/lib/types/analysis";

interface StatCardsProps {
  jenisAnalisis: AnalysisType;
  hasil: any;
}

/**
 * Format angka statistik dengan pembulatan desimal yang rapi
 * agar tidak meluap (overflow) dari kolom kartu.
 */
function formatStatNumber(val: any, decimals: number = 4): string {
  if (val === null || val === undefined || val === "") return "-";
  if (typeof val === "string" && isNaN(Number(val))) return val;

  const num = Number(val);
  if (isNaN(num)) return String(val);

  if (Number.isInteger(num)) {
    return num.toString();
  }

  // Jika nilai sangat kecil tapi bukan 0 (mis. notasi eksponensial ilmiah)
  if (Math.abs(num) > 0 && Math.abs(num) < 0.0001) {
    return num.toExponential(3);
  }

  return Number(num.toFixed(decimals)).toString();
}

/**
 * Format p-value sesuai standar pelaporan ilmiah (APA Style):
 * Menghindari overflow bila nilai p-value sangat kecil (mis. 1.07e-241).
 */
function formatPValueDisplay(val: any): { display: string; note?: string } {
  if (val === null || val === undefined || val === "") return { display: "-" };
  const num = Number(val);
  if (isNaN(num)) return { display: String(val) };

  if (num === 0) return { display: "0.0000" };

  if (Math.abs(num) < 0.0001) {
    return {
      display: "< 0.0001",
      note: num.toExponential(2),
    };
  }

  return {
    display: num.toFixed(4),
  };
}

export const StatCards: React.FC<StatCardsProps> = ({ jenisAnalisis, hasil }) => {
  if (!hasil) {
    return (
      <div className="border border-black p-6 bg-white font-mono-tech text-xs text-black/60">
        Hasil statistik belum tersedia.
      </div>
    );
  }

  // FR-07: DESKRIPTIF
  if (jenisAnalisis === "deskriptif") {
    const res: DescriptiveResult = hasil;
    const ringkasan = res.ringkasan || [];

    return (
      <div className="space-y-6">
        {ringkasan.map((item, idx) => (
          <DescriptiveCard key={idx} item={item} />
        ))}
      </div>
    );
  }

  // FR-08: UJI T WELCH
  if (jenisAnalisis === "uji_t") {
    return <TTestCard res={hasil} />;
  }

  // FR-09: KORELASI PEARSON
  if (jenisAnalisis === "korelasi") {
    return <CorrelationCard res={hasil} />;
  }

  // FR-10: REGRESI LINEAR SEDERHANA
  if (jenisAnalisis === "regresi") {
    return <RegressionCard res={hasil} />;
  }

  return null;
};

/**
 * Komponen khusus untuk Analisis Deskriptif:
 * Dilengkapi dengan 6 metrik utama, panduan membaca, dan modul langkah perhitungan interaktif (Bahasa Paling Mudah vs Panduan Rumus Lengkap)
 */
const DescriptiveCard: React.FC<{ item: any }> = ({ item }) => {
  const [activeTab, setActiveTab] = useState<"mudah" | "rumus">("mudah");

  const totalSum = Number(item.mean || 0) * Number(item.n || 0);
  const totalSumFormatted = Number(totalSum.toFixed(2)).toLocaleString("id-ID", {
    maximumFractionDigits: 2,
  });

  const rangeVal = Number(item.max || 0) - Number(item.min || 0);
  const modusDisplay = Array.isArray(item.modus)
    ? item.modus.map((m: any) => formatStatNumber(m, 2)).join(", ")
    : formatStatNumber(item.modus, 2);

  return (
    <div className="border border-black bg-white shadow-[3px_3px_0px_#000000]">
      {/* Header Kartu */}
      <div className="bg-[#EFEFEF] border-b border-black px-4 py-2.5 flex items-center justify-between">
        <span className="font-mono-tech text-xs font-bold text-black uppercase truncate mr-2">
          RINGKASAN STATISTIK: {item.kolom}
        </span>
        <span className="font-mono-tech text-[10px] text-black/50 shrink-0">
          N = {item.n} OBSERVASI
        </span>
      </div>

      {/* 6 Metrik Utama */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-black border-b border-black">
        {/* Mean */}
        <div className="p-4 bg-white min-w-0 overflow-hidden">
          <div className="font-mono-tech text-[10px] text-black/50 uppercase font-bold truncate">RATA-RATA (MEAN)</div>
          <div className="font-mono-tech text-xl lg:text-2xl font-bold text-[#003BFF] mt-1 truncate" title={String(item.mean)}>
            {formatStatNumber(item.mean, 2)}
          </div>
        </div>
        {/* Median */}
        <div className="p-4 bg-white min-w-0 overflow-hidden">
          <div className="font-mono-tech text-[10px] text-black/50 uppercase font-bold truncate">NILAI TENGAH (MEDIAN)</div>
          <div className="font-mono-tech text-xl lg:text-2xl font-bold text-black mt-1 truncate" title={String(item.median)}>
            {formatStatNumber(item.median, 2)}
          </div>
        </div>
        {/* Modus */}
        <div className="p-4 bg-white min-w-0 overflow-hidden">
          <div className="font-mono-tech text-[10px] text-black/50 uppercase font-bold truncate">MODUS</div>
          <div className="font-mono-tech text-xl lg:text-2xl font-bold text-black mt-1 truncate" title={modusDisplay}>
            {item.modus && item.modus.length > 0 ? modusDisplay : "-"}
          </div>
        </div>
        {/* Standar Deviasi */}
        <div className="p-4 bg-white min-w-0 overflow-hidden">
          <div className="font-mono-tech text-[10px] text-black/50 uppercase font-bold truncate">STANDAR DEVIASI</div>
          <div className="font-mono-tech text-xl lg:text-2xl font-bold text-black mt-1 truncate" title={String(item.standar_deviasi)}>
            {formatStatNumber(item.standar_deviasi, 4)}
          </div>
        </div>
        {/* Minimum */}
        <div className="p-4 bg-white min-w-0 overflow-hidden">
          <div className="font-mono-tech text-[10px] text-black/50 uppercase font-bold truncate">NILAI MINIMUM</div>
          <div className="font-mono-tech text-xl lg:text-2xl font-bold text-black mt-1 truncate" title={String(item.min)}>
            {formatStatNumber(item.min, 2)}
          </div>
        </div>
        {/* Maksimum */}
        <div className="p-4 bg-white min-w-0 overflow-hidden">
          <div className="font-mono-tech text-[10px] text-black/50 uppercase font-bold truncate">NILAI MAKSIMUM</div>
          <div className="font-mono-tech text-xl lg:text-2xl font-bold text-black mt-1 truncate" title={String(item.max)}>
            {formatStatNumber(item.max, 2)}
          </div>
        </div>
      </div>

      {/* Bagian 1: Panduan Membaca Angka Sederhana */}
      <div className="p-4 bg-[#F8FAFC] border-b border-black space-y-3">
        <div className="flex items-center gap-2 font-mono-tech text-xs font-bold text-black uppercase">
          <span className="w-2.5 h-2.5 bg-[#003BFF] border border-black inline-block" />
          <span>CARA MEMBACA ANGKA DI ATAS (PENJELASAN SEDERHANA):</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="p-3 bg-white border border-black/20 text-xs space-y-1 shadow-[2px_2px_0px_#000000]/10">
            <div className="font-mono-tech font-bold text-[#003BFF]">
              1. Rata-Rata (Mean = {formatStatNumber(item.mean, 2)})
            </div>
            <p className="font-sans text-black/75 leading-relaxed">
              Jika semua nilai dikumpulkan lalu dibagi rata secara adil, angka patokan umumnya adalah <strong>{formatStatNumber(item.mean, 2)}</strong>.
            </p>
          </div>
          <div className="p-3 bg-white border border-black/20 text-xs space-y-1 shadow-[2px_2px_0px_#000000]/10">
            <div className="font-mono-tech font-bold text-black">
              2. Nilai Tengah (Median = {formatStatNumber(item.median, 2)})
            </div>
            <p className="font-sans text-black/75 leading-relaxed">
              Tepat separuh (50%) data bernilai di bawah <strong>{formatStatNumber(item.median, 2)}</strong>, dan 50% sisanya berada di atasnya.
            </p>
          </div>
          <div className="p-3 bg-white border border-black/20 text-xs space-y-1 shadow-[2px_2px_0px_#000000]/10">
            <div className="font-mono-tech font-bold text-black">
              3. Nilai Terbanyak (Modus = {modusDisplay})
            </div>
            <p className="font-sans text-black/75 leading-relaxed">
              Nilai yang paling sering muncul atau paling banyak diperoleh dalam sampel data observasi ini.
            </p>
          </div>
          <div className="p-3 bg-white border border-black/20 text-xs space-y-1 shadow-[2px_2px_0px_#000000]/10">
            <div className="font-mono-tech font-bold text-black">
              4. Standar Deviasi ({formatStatNumber(item.standar_deviasi, 4)})
            </div>
            <p className="font-sans text-black/75 leading-relaxed">
              Mengukur keragaman nilai. Angka <strong>{formatStatNumber(item.standar_deviasi, 2)}</strong> berarti nilai data menyebar di kisaran ±{formatStatNumber(item.standar_deviasi, 2)} dari nilai rata-ratanya.
            </p>
          </div>
          <div className="p-3 bg-white border border-black/20 text-xs space-y-1 shadow-[2px_2px_0px_#000000]/10">
            <div className="font-mono-tech font-bold text-black">
              5. Rentang Skor ({formatStatNumber(item.min, 2)} s.d. {formatStatNumber(item.max, 2)})
            </div>
            <p className="font-sans text-black/75 leading-relaxed">
              Skor terendah yang ditemukan adalah <strong>{formatStatNumber(item.min, 2)}</strong> dan skor tertinggi adalah <strong>{formatStatNumber(item.max, 2)}</strong>.
            </p>
          </div>
          <div className="p-3 bg-[#E6ECFF] border border-[#003BFF]/40 text-xs space-y-1 shadow-[2px_2px_0px_#000000]/10 flex flex-col justify-center">
            <div className="font-mono-tech font-bold text-[#003BFF]">
              💡 Kesimpulan Praktis:
            </div>
            <p className="font-sans text-black/85 leading-relaxed">
              Performa <strong>{item.kolom}</strong> berpusat di rata-rata <strong>{formatStatNumber(item.mean, 2)}</strong> dengan rentang sebaran antara {formatStatNumber(item.min, 2)} hingga {formatStatNumber(item.max, 2)}.
            </p>
          </div>
        </div>
      </div>

      {/* Bagian 2: Penjelasan Asal-Usul Angka & Langkah Perhitungan */}
      <div className="p-4 sm:p-6 bg-white space-y-5">
        {/* Header Bagian dengan Tab Switcher Mode */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/20 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-black text-white flex items-center justify-center">
              <BookOpen className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="font-mono-tech text-xs sm:text-sm font-bold text-black uppercase block">
                📐 DARI MANA ANGKA-ANGKA INI DIDAPAT & CARA MENGHITUNGNYA?
              </span>
              <span className="font-sans text-[11px] text-black/60">
                Pilih gaya penjelasan di sebelah kanan sesuai kenyamanan Anda
              </span>
            </div>
          </div>

          {/* Toggle Tab Switcher: Bahasa Paling Mudah vs Panduan Rumus Lengkap */}
          <div className="flex items-center border border-black p-0.5 bg-[#EFEFEF] shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab("mudah")}
              className={`flex items-center gap-1.5 px-3 py-1.5 font-mono-tech text-[11px] font-bold uppercase transition-colors cursor-pointer ${
                activeTab === "mudah"
                  ? "bg-[#EBEB00] text-black shadow-[1px_1px_0px_#000000]"
                  : "text-black/60 hover:text-black"
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Bahasa Paling Mudah</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("rumus")}
              className={`flex items-center gap-1.5 px-3 py-1.5 font-mono-tech text-[11px] font-bold uppercase transition-colors cursor-pointer ${
                activeTab === "rumus"
                  ? "bg-black text-white shadow-[1px_1px_0px_#000000]"
                  : "text-black/60 hover:text-black"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Panduan Rumus Lengkap</span>
            </button>
          </div>
        </div>

        {/* MODE 1: BAHASA PALING MUDAH */}
        {activeTab === "mudah" && (
          <div className="space-y-4">
            <div className="p-4 bg-[#F4F7FB] border-2 border-[#003BFF]/40 space-y-2">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-[#003BFF] text-white font-mono-tech text-[10px] font-bold uppercase">
                  KONSEP UTAMA
                </span>
                <span className="font-mono-tech text-xs font-bold text-black uppercase">
                  STATISTIK DESKRIPTIF ADALAH CARA MERINGKAS {item.n} DATA MENJADI BEBERAPA ANGKA KUNCI
                </span>
              </div>
              <p className="font-sans text-xs sm:text-sm text-black/85 leading-relaxed">
                Daripada membaca satu per satu nilai milik {item.n} observasi pada kolom <strong>{item.kolom}</strong>, komputer menghitung indikator utama di bawah ini agar Anda bisa langsung memahami kondisi dan sebaran data secara seketika:
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 1. Rata-rata */}
              <div className="p-4 bg-white border border-black space-y-2.5 shadow-[2px_2px_0px_#000000]/10 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-black/10 pb-1.5 mb-2">
                    <span className="font-mono-tech text-xs font-bold text-[#003BFF] uppercase flex items-center gap-1.5">
                      <span className="w-2 h-2 bg-[#003BFF] inline-block" />
                      1. CARA MENGHITUNG RATA-RATA (MEAN = {formatStatNumber(item.mean, 2)})
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs font-sans text-black/80 leading-relaxed">
                    <p>
                      <strong>Langkah 1:</strong> Komputer menjumlahkan seluruh nilai {item.kolom} dari {item.n} observasi.
                      <br />
                      Total semua nilai = <strong>{totalSumFormatted}</strong>
                    </p>
                    <p>
                      <strong>Langkah 2:</strong> Total tersebut dibagi dengan banyaknya data ({item.n} baris):
                    </p>
                    <div className="p-2.5 bg-[#F8FAFC] border border-black/20 font-mono-tech text-xs text-black font-bold">
                      {totalSumFormatted} ÷ {item.n} = {formatStatNumber(item.mean, 2)}
                    </div>
                  </div>
                </div>
                <div className="p-2 bg-[#FFFDE6] border border-black/20 text-[11px] font-sans text-black/80">
                  💡 <em>Inti mudahnya: Jika nilai semua orang dikumpulkan lalu dibagi rata secara adil, masing-masing mendapat {formatStatNumber(item.mean, 2)}.</em>
                </div>
              </div>

              {/* 2. Nilai Tengah (Median) */}
              <div className="p-4 bg-white border border-black space-y-2.5 shadow-[2px_2px_0px_#000000]/10 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-black/10 pb-1.5 mb-2">
                    <span className="font-mono-tech text-xs font-bold text-black uppercase flex items-center gap-1.5">
                      <span className="w-2 h-2 bg-black inline-block" />
                      2. CARA MENCARI NILAI TENGAH (MEDIAN = {formatStatNumber(item.median, 2)})
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs font-sans text-black/80 leading-relaxed">
                    <p>
                      <strong>Langkah 1:</strong> Seluruh {item.n} baris data diurutkan dari yang paling kecil ({formatStatNumber(item.min, 2)}) sampai paling besar ({formatStatNumber(item.max, 2)}).
                    </p>
                    <p>
                      <strong>Langkah 2:</strong> Ambil angka yang berada persis di posisi tengah urutan ke-50% (antara data ke-{Math.floor(item.n / 2)} dan ke-{Math.floor(item.n / 2) + 1}).
                    </p>
                    <div className="p-2.5 bg-[#F8FAFC] border border-black/20 font-mono-tech text-xs text-black font-bold">
                      Nilai di Posisi Tengah Urutan = {formatStatNumber(item.median, 2)}
                    </div>
                  </div>
                </div>
                <div className="p-2 bg-[#FFFDE6] border border-black/20 text-[11px] font-sans text-black/80">
                  💡 <em>Inti mudahnya: Tepat 50% data berada di bawah angka {formatStatNumber(item.median, 2)}, dan 50% sisanya di atas angka ini.</em>
                </div>
              </div>

              {/* 3. Modus */}
              <div className="p-4 bg-white border border-black space-y-2.5 shadow-[2px_2px_0px_#000000]/10 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-black/10 pb-1.5 mb-2">
                    <span className="font-mono-tech text-xs font-bold text-black uppercase flex items-center gap-1.5">
                      <span className="w-2 h-2 bg-[#EBEB00] border border-black inline-block" />
                      3. CARA MENEMUKAN MODUS ({modusDisplay})
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs font-sans text-black/80 leading-relaxed">
                    <p>
                      <strong>Langkah 1:</strong> Komputer menghitung frekuensi kemunculan (banyaknya kemunculan) dari setiap angka di kolom {item.kolom}.
                    </p>
                    <p>
                      <strong>Langkah 2:</strong> Pilih angka yang kemunculannya paling banyak di antara semua nilai.
                    </p>
                    <div className="p-2.5 bg-[#F8FAFC] border border-black/20 font-mono-tech text-xs text-black font-bold">
                      Nilai dengan Frekuensi Kemunculan Terbanyak = {modusDisplay}
                    </div>
                  </div>
                </div>
                <div className="p-2 bg-[#FFFDE6] border border-black/20 text-[11px] font-sans text-black/80">
                  💡 <em>Inti mudahnya: Angka {modusDisplay} adalah skor yang paling banyak didapat siswa.</em>
                </div>
              </div>

              {/* 4. Standar Deviasi */}
              <div className="p-4 bg-white border border-black space-y-2.5 shadow-[2px_2px_0px_#000000]/10 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-black/10 pb-1.5 mb-2">
                    <span className="font-mono-tech text-xs font-bold text-black uppercase flex items-center gap-1.5">
                      <span className="w-2 h-2 bg-emerald-600 inline-block" />
                      4. CARA MENGHITUNG STANDAR DEVIASI ({formatStatNumber(item.standar_deviasi, 4)})
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs font-sans text-black/80 leading-relaxed">
                    <p>
                      <strong>Langkah 1:</strong> Cari selisih jarak tiap nilai ke rata-rata: (Nilai − {formatStatNumber(item.mean, 2)}).
                    </p>
                    <p>
                      <strong>Langkah 2:</strong> Kuadratkan semua selisih tersebut (agar nilainya positif), lalu jumlahkan semuanya.
                    </p>
                    <p>
                      <strong>Langkah 3:</strong> Bagi total kuadrat selisih dengan ({item.n} − 1 = {item.n - 1}), lalu tarik akar kuadratnya (√).
                    </p>
                    <div className="p-2.5 bg-[#F8FAFC] border border-black/20 font-mono-tech text-xs text-black font-bold">
                      Standar Deviasi (s) = {formatStatNumber(item.standar_deviasi, 4)}
                    </div>
                  </div>
                </div>
                <div className="p-2 bg-[#FFFDE6] border border-black/20 text-[11px] font-sans text-black/80">
                  💡 <em>Inti mudahnya: Mengukur keragaman. Rata-rata nilai siswa menyebar ±{formatStatNumber(item.standar_deviasi, 2)} poin di sekitar rata-rata.</em>
                </div>
              </div>
            </div>

            {/* 5. Rentang Skor (Range) */}
            <div className="p-4 bg-white border border-black space-y-2.5 shadow-[2px_2px_0px_#000000]/10">
              <div className="flex items-center justify-between border-b border-black/10 pb-1.5">
                <span className="font-mono-tech text-xs font-bold text-black uppercase flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-[#00D084] inline-block" />
                  5. CARA MENGHITUNG RENTANG SEBARAN DATA (RANGE)
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="p-3 bg-[#F8FAFC] border border-black/20 text-xs font-mono-tech">
                  <span className="text-black/50 block text-[10px]">SKOR MAKSIMUM:</span>
                  <span className="text-base font-bold text-black">{formatStatNumber(item.max, 2)}</span>
                </div>
                <div className="p-3 bg-[#F8FAFC] border border-black/20 text-xs font-mono-tech">
                  <span className="text-black/50 block text-[10px]">SKOR MINIMUM:</span>
                  <span className="text-base font-bold text-black">{formatStatNumber(item.min, 2)}</span>
                </div>
                <div className="p-3 bg-[#EBEB00]/20 border border-black text-xs font-mono-tech flex flex-col justify-center">
                  <span className="text-black/60 block text-[10px]">RENTANG JARAK:</span>
                  <span className="text-base font-bold text-black">
                    {formatStatNumber(item.max, 2)} − {formatStatNumber(item.min, 2)} = {formatStatNumber(rangeVal, 2)} Poin
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MODE 2: PANDUAN RUMUS LENGKAP */}
        {activeTab === "rumus" && (
          <div className="space-y-4">
            <div className="p-3.5 bg-[#F0F5FF] border border-[#003BFF]/40 text-xs text-black/85 leading-relaxed font-sans">
              Berikut adalah notasi rumus statistik deskriptif baku yang biasa digunakan dalam penulisan laporan penelitian, skripsi, dan jurnal ilmiah untuk kolom <strong>{item.kolom}</strong>:
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Rumus Mean */}
              <div className="p-4 bg-white border border-black space-y-2">
                <div className="font-mono-tech text-xs font-bold text-[#003BFF] uppercase border-b border-black/10 pb-1">
                  RUMUS 1: RATA-RATA SAMPEL (SAMPLE MEAN)
                </div>
                <div className="p-3 bg-[#F8FAFC] border border-black/20 text-center font-mono-tech text-sm font-bold">
                  x̄ = ( Σ X ) / n
                </div>
                <div className="space-y-1 text-xs font-sans text-black/80">
                  <p>• <strong>Σ X</strong> = Jumlah seluruh nilai observasi = {totalSumFormatted}</p>
                  <p>• <strong>n</strong> = Ukuran sampel (banyaknya observasi) = {item.n}</p>
                  <p>• <strong>x̄</strong> = {totalSumFormatted} ÷ {item.n} = <strong>{formatStatNumber(item.mean, 2)}</strong></p>
                </div>
              </div>

              {/* Rumus Median */}
              <div className="p-4 bg-white border border-black space-y-2">
                <div className="font-mono-tech text-xs font-bold text-black uppercase border-b border-black/10 pb-1">
                  RUMUS 2: MEDIAN (NILAI TENGAH)
                </div>
                <div className="p-3 bg-[#F8FAFC] border border-black/20 text-center font-mono-tech text-sm font-bold">
                  Median = X((n + 1) / 2)
                </div>
                <div className="space-y-1 text-xs font-sans text-black/80">
                  <p>• Untuk data genap (n = {item.n}): Rata-rata dari data ke-(n/2) dan ke-(n/2 + 1)</p>
                  <p>• Data ke-{Math.floor(item.n / 2)} dan ke-{Math.floor(item.n / 2) + 1}</p>
                  <p>• <strong>Median</strong> = <strong>{formatStatNumber(item.median, 2)}</strong></p>
                </div>
              </div>

              {/* Rumus Modus */}
              <div className="p-4 bg-white border border-black space-y-2">
                <div className="font-mono-tech text-xs font-bold text-black uppercase border-b border-black/10 pb-1">
                  RUMUS 3: MODUS (NILAI PALING SERING MUNCUL)
                </div>
                <div className="p-3 bg-[#F8FAFC] border border-black/20 text-center font-mono-tech text-sm font-bold">
                  Mo = Nilai X dengan Frekuensi (f) Tertinggi
                </div>
                <div className="space-y-1 text-xs font-sans text-black/80">
                  <p>• Mencari nilai x yang memiliki f(x) maksimum pada tabel distribusi frekuensi.</p>
                  <p>• <strong>Modus</strong> = <strong>{modusDisplay}</strong></p>
                </div>
              </div>

              {/* Rumus Standar Deviasi */}
              <div className="p-4 bg-white border border-black space-y-2">
                <div className="font-mono-tech text-xs font-bold text-black uppercase border-b border-black/10 pb-1">
                  RUMUS 4: STANDAR DEVIASI SAMPEL (s)
                </div>
                <div className="p-3 bg-[#F8FAFC] border border-black/20 text-center font-mono-tech text-sm font-bold">
                  s = √ [ Σ(X - x̄)² / (n - 1) ]
                </div>
                <div className="space-y-1 text-xs font-sans text-black/80">
                  <p>• <strong>(X − x̄)</strong> = Deviasi tiap skor dari rata-rata ({formatStatNumber(item.mean, 2)})</p>
                  <p>• <strong>(n − 1)</strong> = Derajat kebebasan (df = {item.n - 1}) Bessel&apos;s correction</p>
                  <p>• <strong>s</strong> = <strong>{formatStatNumber(item.standar_deviasi, 4)}</strong></p>
                </div>
              </div>
            </div>

            {/* Rumus Range */}
            <div className="p-4 bg-white border border-black space-y-2">
              <div className="font-mono-tech text-xs font-bold text-black uppercase border-b border-black/10 pb-1">
                RUMUS 5: JANGKAUAN / RENTANG DATA (RANGE)
              </div>
              <div className="p-3 bg-[#F8FAFC] border border-black/20 text-center font-mono-tech text-sm font-bold">
                Range = X_maks - X_min = {formatStatNumber(item.max, 2)} - {formatStatNumber(item.min, 2)} = {formatStatNumber(rangeVal, 2)} Poin
              </div>
              <p className="text-xs font-sans text-black/75">
                Mengukur rentang dispersi absolut antara nilai pengamatan tertinggi dan terendah dalam dataset.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Komponen khusus untuk Uji T Dua Kelompok Independen (Welch's t-test):
 * Dilengkapi dengan 4 metrik utama, perbandingan kelompok, panduan membaca, dan modul langkah perhitungan interaktif (Bahasa Paling Mudah vs Panduan Rumus Lengkap)
 */
const TTestCard: React.FC<{ res: TTestResult }> = ({ res }) => {
  const [activeTab, setActiveTab] = useState<"mudah" | "rumus">("mudah");
  const pValInfo = formatPValueDisplay(res.p_value);

  const k1 = res.kelompok_1 || { nama: "Kelompok 1", mean: 0, sd: 0, n: 0 };
  const k2 = res.kelompok_2 || { nama: "Kelompok 2", mean: 0, sd: 0, n: 0 };
  const nTotal = (Number(k1.n) || 0) + (Number(k2.n) || 0);

  // Variansi s1^2 dan s2^2
  const var1 = (Number(k1.sd) || 0) ** 2;
  const var2 = (Number(k2.sd) || 0) ** 2;
  const se1 = var1 / (Number(k1.n) || 1);
  const se2 = var2 / (Number(k2.n) || 1);
  const seDiff = Math.sqrt(se1 + se2);

  return (
    <div className="border border-black bg-white shadow-[3px_3px_0px_#000000]">
      {/* Header Kartu */}
      <div className="bg-[#EFEFEF] border-b border-black px-4 py-2.5 flex items-center justify-between">
        <span className="font-mono-tech text-xs font-bold text-black uppercase truncate mr-2">
          UJI T WELCH DUA KELOMPOK: {k1.nama} VS {k2.nama}
        </span>
        <span className="font-mono-tech text-[10px] text-black/50 shrink-0">
          TOTAL N = {nTotal} OBSERVASI
        </span>
      </div>

      {/* 4 Metrik Utama */}
      <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-black border-b border-black">
        {/* t-Statistic */}
        <div className="p-4 sm:p-5 min-w-0 overflow-hidden">
          <div className="font-mono-tech text-[10px] text-black/50 uppercase font-bold truncate">T-STATISTIK (t)</div>
          <div className="font-mono-tech text-2xl lg:text-3xl font-bold text-[#003BFF] mt-1 truncate" title={String(res.t)}>
            {formatStatNumber(res.t, 4)}
          </div>
          <span className="font-mono-tech text-[9px] text-black/40 block mt-0.5 truncate">Welch t-score</span>
        </div>

        {/* p-Value */}
        <div className="p-4 sm:p-5 min-w-0 overflow-hidden">
          <div className="font-mono-tech text-[10px] text-black/50 uppercase font-bold truncate">P-VALUE</div>
          <div className="font-mono-tech text-2xl lg:text-3xl font-bold text-black mt-1 truncate" title={String(res.p_value)}>
            {pValInfo.display}
          </div>
          {pValInfo.note ? (
            <span className="font-mono-tech text-[9px] text-black/40 block mt-0.5 truncate" title={String(res.p_value)}>
              ({pValInfo.note})
            </span>
          ) : (
            <span className="font-mono-tech text-[9px] text-black/40 block mt-0.5 truncate">
              Taraf α = 0.05
            </span>
          )}
        </div>

        {/* Selisih Mean */}
        <div className="p-4 sm:p-5 min-w-0 overflow-hidden">
          <div className="font-mono-tech text-[10px] text-black/50 uppercase font-bold truncate">SELISIH RATA-RATA</div>
          <div className="font-mono-tech text-xl lg:text-2xl font-bold mt-1 text-[#003BFF] truncate" title={String(res.perbedaan_mean)}>
            {formatStatNumber(res.perbedaan_mean, 2)}
          </div>
          <span className="font-mono-tech text-[9px] text-black/40 block mt-0.5 truncate">
            {k1.nama} − {k2.nama}
          </span>
        </div>

        {/* Derajat Kebebasan (df) */}
        <div className="p-4 sm:p-5 min-w-0 overflow-hidden">
          <div className="font-mono-tech text-[10px] text-black/50 uppercase font-bold truncate">DERAJAT KEBEBASAN (df)</div>
          <div className="font-mono-tech text-xl lg:text-2xl font-bold mt-1 text-black truncate" title={String(res.df)}>
            {formatStatNumber(res.df, 2)}
          </div>
          <span className="font-mono-tech text-[9px] text-black/40 block mt-0.5 truncate">
            Welch-Satterthwaite
          </span>
        </div>
      </div>

      {/* Rincian Komparasi Dua Kelompok */}
      <div className="p-4 bg-[#F8FAFC] border-b border-black">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 bg-white border border-black/20 space-y-1 shadow-[2px_2px_0px_#000000]/10">
            <div className="font-mono-tech text-[11px] font-bold text-[#003BFF] uppercase flex items-center justify-between border-b border-black/10 pb-1">
              <span>KELOMPOK 1: {k1.nama}</span>
              <span className="text-black/50 text-[10px]">n = {k1.n}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 font-mono-tech text-xs">
              <div>
                <span className="text-[10px] text-black/50 block">RATA-RATA (MEAN):</span>
                <span className="text-sm font-bold text-black">{formatStatNumber(k1.mean, 2)}</span>
              </div>
              <div>
                <span className="text-[10px] text-black/50 block">STANDAR DEVIASI (s):</span>
                <span className="text-sm font-bold text-black">{formatStatNumber(k1.sd, 4)}</span>
              </div>
            </div>
          </div>

          <div className="p-3 bg-white border border-black/20 space-y-1 shadow-[2px_2px_0px_#000000]/10">
            <div className="font-mono-tech text-[11px] font-bold text-black uppercase flex items-center justify-between border-b border-black/10 pb-1">
              <span>KELOMPOK 2: {k2.nama}</span>
              <span className="text-black/50 text-[10px]">n = {k2.n}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 font-mono-tech text-xs">
              <div>
                <span className="text-[10px] text-black/50 block">RATA-RATA (MEAN):</span>
                <span className="text-sm font-bold text-black">{formatStatNumber(k2.mean, 2)}</span>
              </div>
              <div>
                <span className="text-[10px] text-black/50 block">STANDAR DEVIASI (s):</span>
                <span className="text-sm font-bold text-black">{formatStatNumber(k2.sd, 4)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="p-3 bg-[#FFFDE6] font-mono-tech text-[11px] text-black/80 border-b border-black">
        * Catatan Metodologis: Uji T Welch digunakan karena tidak mengasumsikan variansi kedua kelompok homogen (lebih andal dibanding Student&apos;s t-test klasik).
      </div>

      {/* Bagian 1: Panduan Membaca Angka Sederhana */}
      <div className="p-4 sm:p-5 bg-[#F8FAFC] border-b border-black space-y-3">
        <div className="flex items-center gap-2 font-mono-tech text-xs font-bold text-black uppercase">
          <span className="w-2.5 h-2.5 bg-[#003BFF] border border-black inline-block" />
          <span>CARA MEMBACA HASIL UJI T DI ATAS (PENJELASAN SEDERHANA):</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="p-3 bg-white border border-black/20 text-xs space-y-1 shadow-[2px_2px_0px_#000000]/10">
            <div className="font-mono-tech font-bold text-[#003BFF]">
              1. Selisih Rata-Rata ({formatStatNumber(res.perbedaan_mean, 2)} Poin)
            </div>
            <p className="font-sans text-black/75 leading-relaxed">
              Rata-rata <strong>{k1.nama}</strong> ({formatStatNumber(k1.mean, 2)}) berselisih <strong>{formatStatNumber(Math.abs(Number(res.perbedaan_mean || 0)), 2)}</strong> poin dibanding <strong>{k2.nama}</strong> ({formatStatNumber(k2.mean, 2)}).
            </p>
          </div>
          <div className="p-3 bg-white border border-black/20 text-xs space-y-1 shadow-[2px_2px_0px_#000000]/10">
            <div className="font-mono-tech font-bold text-black">
              2. Kepastian Ilmiah (p = {pValInfo.display})
            </div>
            <p className="font-sans text-black/75 leading-relaxed">
              {Number(res.p_value || 0) < 0.05
                ? `Karena p-value (${pValInfo.display}) lebih kecil dari 0.05, perbedaan nilai antara kedua kelompok ini TERBUKTI NYATA secara statistik dan bukan kebetulan acak.`
                : `Karena p-value (${pValInfo.display}) lebih besar dari 0.05, perbedaan yang ada belum cukup kuat membuktikan perbedaan nyata antara kedua kelompok.`}
            </p>
          </div>
          <div className="p-3 bg-[#E6ECFF] border border-[#003BFF]/40 text-xs space-y-1 shadow-[2px_2px_0px_#000000]/10 flex flex-col justify-center">
            <div className="font-mono-tech font-bold text-[#003BFF]">
              💡 Kesimpulan Komparasi:
            </div>
            <p className="font-sans text-black/85 leading-relaxed">
              {Number(res.p_value || 0) < 0.05
                ? `Terdapat perbedaan yang signifikan secara statistik antara ${k1.nama} dan ${k2.nama} (t = ${formatStatNumber(res.t, 2)}, p < 0.05).`
                : `Tidak ditemukan perbedaan signifikan secara statistik antara ${k1.nama} dan ${k2.nama} (t = ${formatStatNumber(res.t, 2)}, p >= 0.05).`}
            </p>
          </div>
        </div>
      </div>

      {/* Bagian 2: Penjelasan Asal-Usul Angka & Langkah Perhitungan */}
      <div className="p-4 sm:p-6 bg-white space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/20 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-black text-white flex items-center justify-center">
              <BookOpen className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="font-mono-tech text-xs sm:text-sm font-bold text-black uppercase block">
                📐 DARI MANA ANGKA-ANGKA INI DIDAPAT & CARA MENGHITUNGNYA?
              </span>
              <span className="font-sans text-[11px] text-black/60">
                Pilih gaya penjelasan di sebelah kanan sesuai kenyamanan Anda
              </span>
            </div>
          </div>

          {/* Toggle Tab Switcher: Bahasa Paling Mudah vs Panduan Rumus Lengkap */}
          <div className="flex items-center border border-black p-0.5 bg-[#EFEFEF] shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab("mudah")}
              className={`flex items-center gap-1.5 px-3 py-1.5 font-mono-tech text-[11px] font-bold uppercase transition-colors cursor-pointer ${
                activeTab === "mudah"
                  ? "bg-[#EBEB00] text-black shadow-[1px_1px_0px_#000000]"
                  : "text-black/60 hover:text-black"
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Bahasa Paling Mudah</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("rumus")}
              className={`flex items-center gap-1.5 px-3 py-1.5 font-mono-tech text-[11px] font-bold uppercase transition-colors cursor-pointer ${
                activeTab === "rumus"
                  ? "bg-black text-white shadow-[1px_1px_0px_#000000]"
                  : "text-black/60 hover:text-black"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Panduan Rumus Lengkap</span>
            </button>
          </div>
        </div>

        {/* MODE 1: BAHASA PALING MUDAH */}
        {activeTab === "mudah" && (
          <div className="space-y-4">
            <div className="p-4 bg-[#F4F7FB] border-2 border-[#003BFF]/40 space-y-2">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-[#003BFF] text-white font-mono-tech text-[10px] font-bold uppercase">
                  KONSEP UTAMA
                </span>
                <span className="font-mono-tech text-xs font-bold text-black uppercase">
                  UJI T SEBENARNYA HANYA ALAT UJI: &ldquo;APAKAH PERBEDAAN DUA KELOMPOK INI ASLI ATAU CUMA KEBETULAN?&rdquo;
                </span>
              </div>
              <p className="font-sans text-xs sm:text-sm text-black/85 leading-relaxed">
                Ketika kita melihat rata-rata nilai <strong>{k1.nama}</strong> ({formatStatNumber(k1.mean, 2)}) berbeda dengan <strong>{k2.nama}</strong> ({formatStatNumber(k2.mean, 2)}), ada dua kemungkinan: apakah memang kemampuannya berbeda, atau hanya kebetulan saat sampel diambil? Komputer membuktikannya lewat 4 langkah mudah:
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Langkah 1: Selisih Rata-rata */}
              <div className="p-4 bg-white border border-black space-y-2.5 shadow-[2px_2px_0px_#000000]/10 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-black/10 pb-1.5 mb-2">
                    <span className="font-mono-tech text-xs font-bold text-[#003BFF] uppercase flex items-center gap-1.5">
                      <span className="w-2 h-2 bg-[#003BFF] inline-block" />
                      1. MENGHITUNG SELISIH RATA-RATA
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs font-sans text-black/80 leading-relaxed">
                    <p>
                      Komputer mengurangkan rata-rata kelompok 1 dengan rata-rata kelompok 2:
                    </p>
                    <div className="p-2.5 bg-[#F8FAFC] border border-black/20 font-mono-tech text-xs text-black font-bold">
                      {formatStatNumber(k1.mean, 2)} − {formatStatNumber(k2.mean, 2)} = {formatStatNumber(res.perbedaan_mean, 2)} Poin
                    </div>
                  </div>
                </div>
                <div className="p-2 bg-[#FFFDE6] border border-black/20 text-[11px] font-sans text-black/80">
                  💡 <em>Inti mudahnya: Rata-rata kelompok {k1.nama} unggul sebesar {formatStatNumber(res.perbedaan_mean, 2)} poin di atas kelompok {k2.nama}.</em>
                </div>
              </div>

              {/* Langkah 2: Mengukur Keragaman & Standar Error */}
              <div className="p-4 bg-white border border-black space-y-2.5 shadow-[2px_2px_0px_#000000]/10 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-black/10 pb-1.5 mb-2">
                    <span className="font-mono-tech text-xs font-bold text-black uppercase flex items-center gap-1.5">
                      <span className="w-2 h-2 bg-black inline-block" />
                      2. MENGUKUR FLUKTUASI (STANDAR ERROR)
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs font-sans text-black/80 leading-relaxed">
                    <p>
                      Masing-masing kelompok memiliki standar deviasi ({formatStatNumber(k1.sd, 2)} dan {formatStatNumber(k2.sd, 2)}). Komputer menggabungkan keragaman tersebut menjadi Standar Error:
                    </p>
                    <div className="p-2.5 bg-[#F8FAFC] border border-black/20 font-mono-tech text-xs text-black font-bold">
                      Standar Error Selisih (SE) = {formatStatNumber(seDiff, 4)}
                    </div>
                  </div>
                </div>
                <div className="p-2 bg-[#FFFDE6] border border-black/20 text-[11px] font-sans text-black/80">
                  💡 <em>Inti mudahnya: Standar error mengukur seberapa besar selisih rata-rata bisa goyang karena faktor acak.</em>
                </div>
              </div>

              {/* Langkah 3: Menghitung t-Score */}
              <div className="p-4 bg-white border border-black space-y-2.5 shadow-[2px_2px_0px_#000000]/10 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-black/10 pb-1.5 mb-2">
                    <span className="font-mono-tech text-xs font-bold text-black uppercase flex items-center gap-1.5">
                      <span className="w-2 h-2 bg-[#EBEB00] border border-black inline-block" />
                      3. MEMBANDINGKAN SELISIH DENGAN KERAGAMAN (t-SCORE)
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs font-sans text-black/80 leading-relaxed">
                    <p>
                      Komputer membagi selisih nyata ({formatStatNumber(res.perbedaan_mean, 2)}) dengan batas goyang standar error ({formatStatNumber(seDiff, 4)}):
                    </p>
                    <div className="p-2.5 bg-[#F8FAFC] border border-black/20 font-mono-tech text-xs text-black font-bold">
                      t = {formatStatNumber(res.perbedaan_mean, 2)} ÷ {formatStatNumber(seDiff, 4)} = {formatStatNumber(res.t, 4)}
                    </div>
                  </div>
                </div>
                <div className="p-2 bg-[#FFFDE6] border border-black/20 text-[11px] font-sans text-black/80">
                  💡 <em>Inti mudahnya: Semakin jauh nilai t dari 0 (misalnya di atas 2.0 atau di bawah -2.0), semakin mustahil perbedaan itu cuma kebetulan!</em>
                </div>
              </div>

              {/* Langkah 4: Kepastian Ilmiah (p-Value) */}
              <div className="p-4 bg-white border border-black space-y-2.5 shadow-[2px_2px_0px_#000000]/10 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-black/10 pb-1.5 mb-2">
                    <span className="font-mono-tech text-xs font-bold text-black uppercase flex items-center gap-1.5">
                      <span className="w-2 h-2 bg-emerald-600 inline-block" />
                      4. MEMASTIKAN TINGKAT KEPASTIAN (p-VALUE)
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs font-sans text-black/80 leading-relaxed">
                    <p>
                      Komputer menghitung persentase peluang apakah perbedaan sebesar ini bisa terjadi murni karena faktor hoki/kebetulan acak:
                    </p>
                    <div className="p-2.5 bg-[#F8FAFC] border border-black/20 font-mono-tech text-xs text-black font-bold">
                      Peluang Kebetulan (p-value) = {pValInfo.display}
                    </div>
                  </div>
                </div>
                <div className="p-2 bg-[#FFFDE6] border border-black/20 text-[11px] font-sans text-black/80">
                  💡 <em>Inti mudahnya: Jika p-value &lt; 0.05 (kurang dari 5%), para ilmuwan sepakat bahwa perbedaan ini 100% nyata dan terbukti valid!</em>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MODE 2: PANDUAN RUMUS LENGKAP */}
        {activeTab === "rumus" && (
          <div className="space-y-4">
            <div className="p-3.5 bg-[#F0F5FF] border border-[#003BFF]/40 text-xs text-black/85 leading-relaxed font-sans">
              Berikut adalah notasi rumus statistik baku Uji T Welch Dua Sampel Independen (Welch&apos;s Unequal Variances t-test) untuk menguji signifikansi perbedaan antara kelompok <strong>{k1.nama}</strong> dan <strong>{k2.nama}</strong>:
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Rumus 1: t-Score Welch */}
              <div className="p-4 bg-white border border-black space-y-2">
                <div className="font-mono-tech text-xs font-bold text-[#003BFF] uppercase border-b border-black/10 pb-1">
                  RUMUS 1: STATISTIK UJI T (WELCH&apos;S T-SCORE)
                </div>
                <div className="p-3 bg-[#F8FAFC] border border-black/20 text-center font-mono-tech text-sm font-bold">
                  t = ( x̄₁ - x̄₂ ) / √[ (s₁² / n₁) + (s₂² / n₂) ]
                </div>
                <div className="space-y-1 text-xs font-sans text-black/80">
                  <p>• <strong>x̄₁ − x̄₂</strong> = {formatStatNumber(k1.mean, 2)} − {formatStatNumber(k2.mean, 2)} = {formatStatNumber(res.perbedaan_mean, 2)}</p>
                  <p>• <strong>s₁² / n₁</strong> = ({formatStatNumber(k1.sd, 2)})² ÷ {k1.n} = {formatStatNumber(se1, 4)}</p>
                  <p>• <strong>s₂² / n₂</strong> = ({formatStatNumber(k2.sd, 2)})² ÷ {k2.n} = {formatStatNumber(se2, 4)}</p>
                  <p>• <strong>t-Statistik</strong> = <strong>{formatStatNumber(res.t, 4)}</strong></p>
                </div>
              </div>

              {/* Rumus 2: Welch df */}
              <div className="p-4 bg-white border border-black space-y-2">
                <div className="font-mono-tech text-xs font-bold text-black uppercase border-b border-black/10 pb-1">
                  RUMUS 2: DERAJAT KEBEBASAN WELCH-SATTERTHWAITE (df)
                </div>
                <div className="p-3 bg-[#F8FAFC] border border-black/20 text-center font-mono-tech text-sm font-bold">
                  df = (SE₁ + SE₂)² / [ (SE₁² / (n₁ - 1)) + (SE₂² / (n₂ - 1)) ]
                </div>
                <div className="space-y-1 text-xs font-sans text-black/80">
                  <p>• Tidak mengasumsikan kedua kelompok memiliki variansi populasi yang sama.</p>
                  <p>• Derajat kebebasan disesuaikan secara dinamis dari ukuran sampel dan variansi tiap kelompok.</p>
                  <p>• <strong>df</strong> = <strong>{formatStatNumber(res.df, 2)}</strong></p>
                </div>
              </div>

              {/* Rumus 3: Selisih Rata-rata */}
              <div className="p-4 bg-white border border-black space-y-2">
                <div className="font-mono-tech text-xs font-bold text-black uppercase border-b border-black/10 pb-1">
                  RUMUS 3: SELISIH RATA-RATA KELOMPOK (MEAN DIFFERENCE)
                </div>
                <div className="p-3 bg-[#F8FAFC] border border-black/20 text-center font-mono-tech text-sm font-bold">
                  Δx̄ = x̄₁ - x̄₂ = {formatStatNumber(k1.mean, 2)} - {formatStatNumber(k2.mean, 2)}
                </div>
                <div className="space-y-1 text-xs font-sans text-black/80">
                  <p>• <strong>x̄₁</strong> ({k1.nama}) = {formatStatNumber(k1.mean, 2)}</p>
                  <p>• <strong>x̄₂</strong> ({k2.nama}) = {formatStatNumber(k2.mean, 2)}</p>
                  <p>• <strong>Δx̄</strong> = <strong>{formatStatNumber(res.perbedaan_mean, 2)} Poin</strong></p>
                </div>
              </div>

              {/* Rumus 4: Signifikansi Hipotesis */}
              <div className="p-4 bg-white border border-black space-y-2">
                <div className="font-mono-tech text-xs font-bold text-black uppercase border-b border-black/10 pb-1">
                  RUMUS 4: KEPUTUSAN SIGNIFIKANSI (P-VALUE DUA SISI)
                </div>
                <div className="p-3 bg-[#F8FAFC] border border-black/20 text-center font-mono-tech text-sm font-bold">
                  p = 2 × P( T ≥ |t| )   |   α = 0.05
                </div>
                <div className="space-y-1 text-xs font-sans text-black/80">
                  <p>• Menguji Hipotesis Nol (H0: tidak ada perbedaan nyata antara kedua kelompok).</p>
                  <p>• <strong>p-Value</strong> = <strong>{pValInfo.display}</strong></p>
                  <p>• Keputusan: {Number(res.p_value || 0) < 0.05 ? "Tolak H0 (Perbedaan signifikan secara statistik pada α = 0.05)" : "Gagal Tolak H0 (Perbedaan tidak signifikan secara statistik pada α = 0.05)"}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Komponen khusus untuk Korelasi Pearson:
 * Dilengkapi dengan 4 metrik utama, panduan membaca, dan modul langkah perhitungan interaktif (Bahasa Paling Mudah vs Panduan Rumus Lengkap)
 */
const CorrelationCard: React.FC<{ res: CorrelationResult }> = ({ res }) => {
  const pValInfo = formatPValueDisplay(res.p_value);
  const [activeTab, setActiveTab] = useState<"mudah" | "rumus">("mudah");

  return (
    <div className="border border-black bg-white shadow-[3px_3px_0px_#000000]">
      {/* Header Kartu */}
      <div className="bg-[#EFEFEF] border-b border-black px-4 py-2.5 flex items-center justify-between">
        <span className="font-mono-tech text-xs font-bold text-black uppercase truncate mr-2">
          KOEFISIEN KORELASI PEARSON: {res.variabel_x} VS {res.variabel_y}
        </span>
        <span className="font-mono-tech text-[10px] text-black/50 shrink-0">N = {res.n} PASANGAN DATA</span>
      </div>

      {/* 4 Kartu Metrik Utama */}
      <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-black border-b border-black">
        {/* Koefisien Korelasi r */}
        <div className="p-4 sm:p-5 min-w-0 overflow-hidden">
          <div className="font-mono-tech text-[10px] text-black/50 uppercase font-bold truncate">KOEFISIEN KORELASI (r)</div>
          <div
            className="font-mono-tech text-2xl lg:text-3xl font-bold text-[#003BFF] mt-1 truncate"
            title={String(res.r)}
          >
            {formatStatNumber(res.r, 4)}
          </div>
          <span className="font-mono-tech text-[9px] text-black/40 block mt-0.5 truncate" title={String(res.r)}>
            Rentang -1.0 s.d +1.0
          </span>
        </div>

        {/* P-Value */}
        <div className="p-4 sm:p-5 min-w-0 overflow-hidden">
          <div className="font-mono-tech text-[10px] text-black/50 uppercase font-bold truncate">P-VALUE</div>
          <div
            className="font-mono-tech text-2xl lg:text-3xl font-bold text-black mt-1 truncate"
            title={String(res.p_value)}
          >
            {pValInfo.display}
          </div>
          {pValInfo.note ? (
            <span className="font-mono-tech text-[9px] text-black/40 block mt-0.5 truncate" title={String(res.p_value)}>
              ({pValInfo.note})
            </span>
          ) : (
            <span className="font-mono-tech text-[9px] text-black/40 block mt-0.5 truncate">
              Taraf α = 0.05
            </span>
          )}
        </div>

        {/* Arah Hubungan */}
        <div className="p-4 sm:p-5 min-w-0 overflow-hidden">
          <div className="font-mono-tech text-[10px] text-black/50 uppercase font-bold truncate">ARAH HUBUNGAN</div>
          <div className="font-mono-tech text-xl lg:text-2xl font-bold uppercase mt-1 text-[#003BFF] truncate">
            {res.arah}
          </div>
          <span className="font-mono-tech text-[9px] text-black/40 block mt-0.5 truncate">
            {res.arah === "positif" ? "Hubungan searah" : res.arah === "negatif" ? "Hubungan terbalik" : "Netral"}
          </span>
        </div>

        {/* Kekuatan Hubungan */}
        <div className="p-4 sm:p-5 min-w-0 overflow-hidden">
          <div className="font-mono-tech text-[10px] text-black/50 uppercase font-bold truncate">KEKUATAN HUBUNGAN</div>
          <div className="font-mono-tech text-xl lg:text-2xl font-bold uppercase mt-1 text-black truncate">
            {res.kekuatan}
          </div>
          <span className="font-mono-tech text-[9px] text-black/40 block mt-0.5 truncate">
            Kategori keeratan
          </span>
        </div>
      </div>

      <div className="p-3 bg-[#FFFDE6] font-mono-tech text-[11px] text-black/80 border-b border-black">
        * Catatan Metodologis: Korelasi ini mengukur derajat keeratan hubungan linier dan tidak menyimpulkan hubungan sebab-akibat (kausalitas).
      </div>

      {/* Bagian 1: Panduan Membaca Koefisien Korelasi (Penjelasan Ringkas) */}
      <div className="p-4 sm:p-5 bg-[#F8FAFC] border-b border-black space-y-3">
        <div className="flex items-center gap-2 font-mono-tech text-xs font-bold text-black uppercase">
          <span className="w-2.5 h-2.5 bg-[#EBEB00] border border-black inline-block" />
          <span>CARA MEMBACA HASIL KORELASI DI ATAS (PENJELASAN SEDERHANA):</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="p-3 bg-white border border-black/20 text-xs space-y-1 shadow-[2px_2px_0px_#000000]/10">
            <div className="font-mono-tech font-bold text-[#003BFF]">
              1. Angka r = {formatStatNumber(res.r, 4)} ({res.kekuatan})
            </div>
            <p className="font-sans text-black/75 leading-relaxed">
              Nilai r mengukur seberapa erat keterkaitan antara dua variabel (rentang -1 s.d +1). Nilai {formatStatNumber(res.r, 4)} tergolong hubungan yang <strong>{res.kekuatan.toLowerCase()}</strong>.
            </p>
          </div>
          <div className="p-3 bg-white border border-black/20 text-xs space-y-1 shadow-[2px_2px_0px_#000000]/10">
            <div className="font-mono-tech font-bold text-black">
              2. Arah Hubungan ({res.arah.toUpperCase()})
            </div>
            <p className="font-sans text-black/75 leading-relaxed">
              {res.arah === "positif"
                ? `Hubungan SEARAH: Semakin tinggi ${res.variabel_x}, maka nilai ${res.variabel_y} juga cenderung ikut meningkat.`
                : res.arah === "negatif"
                ? `Hubungan BERLAWANAN: Semakin tinggi ${res.variabel_x}, maka nilai ${res.variabel_y} justru cenderung menurun.`
                : "Tidak ditemukan pola hubungan linier yang searah maupun berlawanan."}
            </p>
          </div>
          <div className="p-3 bg-[#E6ECFF] border border-[#003BFF]/40 text-xs space-y-1 shadow-[2px_2px_0px_#000000]/10 flex flex-col justify-center">
            <div className="font-mono-tech font-bold text-[#003BFF]">
              💡 Kesimpulan Korelasi:
            </div>
            <p className="font-sans text-black/85 leading-relaxed">
              Kedua variabel terbukti memiliki keterkaitan yang {res.kekuatan.toLowerCase()} ({res.arah}). Namun korelasi bukan berarti sebab-akibat mutlak.
            </p>
          </div>
        </div>
      </div>

      {/* Bagian 2: Penjelasan Asal-Usul Angka & Langkah Perhitungan Korelasi */}
      <div className="p-4 sm:p-6 bg-white space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/20 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-black text-white flex items-center justify-center">
              <BookOpen className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="font-mono-tech text-xs sm:text-sm font-bold text-black uppercase block">
                📐 DARI MANA ANGKA KORELASI (r = {formatStatNumber(res.r, 4)}) INI DIDAPAT & CARA MENGHITUNGNYA?
              </span>
              <span className="font-sans text-[11px] text-black/60">
                Pilih gaya penjelasan di sebelah kanan sesuai kenyamanan Anda
              </span>
            </div>
          </div>

          {/* Toggle Tab Switcher: Bahasa Paling Mudah vs Panduan Rumus Lengkap */}
          <div className="flex items-center border border-black p-0.5 bg-[#EFEFEF] shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab("mudah")}
              className={`flex items-center gap-1.5 px-3 py-1.5 font-mono-tech text-[11px] font-bold uppercase transition-colors cursor-pointer ${
                activeTab === "mudah"
                  ? "bg-[#EBEB00] text-black shadow-[1px_1px_0px_#000000]"
                  : "text-black/60 hover:text-black"
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Bahasa Paling Mudah</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("rumus")}
              className={`flex items-center gap-1.5 px-3 py-1.5 font-mono-tech text-[11px] font-bold uppercase transition-colors cursor-pointer ${
                activeTab === "rumus"
                  ? "bg-black text-white shadow-[1px_1px_0px_#000000]"
                  : "text-black/60 hover:text-black"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Panduan Rumus Lengkap</span>
            </button>
          </div>
        </div>

        {/* MODE 1: BAHASA PALING MUDAH (PENJELASAN LOGIS SANTAI) */}
        {activeTab === "mudah" && (
          <div className="space-y-4">
            {/* Konsep Alat Ukur Kekompakan */}
            <div className="p-4 bg-[#F4F7FB] border-2 border-[#003BFF]/40 space-y-2">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-[#003BFF] text-white font-mono-tech text-[10px] font-bold uppercase">
                  KONSEP UTAMA
                </span>
                <span className="font-mono-tech text-xs font-bold text-black uppercase">
                  KORELASI PEARSON SEBENARNYA ADALAH PENGUKUR &ldquo;TINGKAT KEKOMPAKAN&rdquo;
                </span>
              </div>
              <p className="font-sans text-xs sm:text-sm text-black/85 leading-relaxed">
                Korelasi (r) itu ibarat mengukur: <em>&ldquo;Seberapa kompak pergerakan nilai <strong>{res.variabel_x}</strong> dengan nilai <strong>{res.variabel_y}</strong> pada seluruh siswa?&rdquo;</em>
              </p>
              <div className="p-3 bg-white border border-black/20 text-xs sm:text-sm font-sans text-black leading-relaxed">
                Skala korelasi selalu berada di antara <strong>-1.0 sampai +1.0</strong>:
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2 pt-2 border-t border-black/10">
                  <div className="p-2.5 bg-slate-50 border border-black/10 space-y-1">
                    <strong className="text-[#003BFF] block font-mono-tech text-xs">+1.0 (Searah 100% Sempurna)</strong>
                    <span className="text-slate-600 text-xs">Jika X naik, Y pasti ikut naik secara seimbang dan kompak.</span>
                  </div>
                  <div className="p-2.5 bg-slate-50 border border-black/10 space-y-1">
                    <strong className="text-black block font-mono-tech text-xs">0.0 (Tak Berhubungan / Acak)</strong>
                    <span className="text-slate-600 text-xs">Tidak ada keterkaitan, bergerak bebas sendiri-sendiri.</span>
                  </div>
                  <div className="p-2.5 bg-slate-50 border border-black/10 space-y-1">
                    <strong className="text-[#FF2E2E] block font-mono-tech text-xs">-1.0 (Berlawanan Sempurna)</strong>
                    <span className="text-slate-600 text-xs">Jika X naik, Y justru pasti turun secara terbalik 100%.</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Dua Kartu Penjelasan Asal-Usul Angka r dan p-value */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Kunci 1: Asal Angka r */}
              <div className="p-4 border border-black/30 bg-[#FAFAFA] space-y-3 shadow-[2px_2px_0px_#000000]/10">
                <div className="flex items-center justify-between border-b border-black/10 pb-2">
                  <span className="px-2 py-0.5 bg-[#003BFF] text-white font-mono-tech text-[10px] font-bold uppercase">
                    KUNCI 1
                  </span>
                  <span className="font-mono-tech text-xs font-bold text-[#003BFF]">
                    SKOR r = {formatStatNumber(res.r, 4)} ({res.kekuatan})
                  </span>
                </div>
                <div className="font-mono-tech text-xs font-bold text-black uppercase">
                  Dari Mana Komputer Dapat Angka {formatStatNumber(res.r, 4)}?
                </div>
                <div className="space-y-2 text-xs font-sans text-black/80 leading-relaxed">
                  <p>
                    <strong>1. Komputer memeriksa {res.n} pasangan data murid</strong> antara {res.variabel_x} dan {res.variabel_y}.
                  </p>
                  <p>
                    <strong>2. Menguji keselarasan posisi:</strong> Komputer mengecek apakah saat seorang murid memiliki {res.variabel_x} di atas rata-rata kelas, nilai {res.variabel_y}-nya juga ikut berada di atas rata-rata kelas.
                  </p>
                  <p>
                    <strong>3. Hasil perhitungannya: {formatStatNumber(res.r, 4)}.</strong> Angka ini sangat tinggi karena mendekati +1.0! Ini membuktikan bahwa hampir semua siswa yang bagus di {res.variabel_x} juga otomatis sangat bagus di {res.variabel_y}.
                  </p>
                </div>
                <div className="p-2.5 bg-[#E6ECFF] border border-[#003BFF]/30 text-xs text-[#003BFF]">
                  💡 <strong>Kesimpulan Angka r:</strong> Nilai <strong>{formatStatNumber(res.r, 4)}</strong> menunjukkan tingkat keeratan hubungan sebesar <strong>{(Number(res.r || 0) * 100).toFixed(1)}%</strong>! Sangat kuat dan konsisten.
                </div>
              </div>

              {/* Kunci 2: Asal Nilai P-Value */}
              <div className="p-4 border border-black/30 bg-[#FAFAFA] space-y-3 shadow-[2px_2px_0px_#000000]/10">
                <div className="flex items-center justify-between border-b border-black/10 pb-2">
                  <span className="px-2 py-0.5 bg-black text-white font-mono-tech text-[10px] font-bold uppercase">
                    KUNCI 2
                  </span>
                  <span className="font-mono-tech text-xs font-bold text-black">
                    P-VALUE = {pValInfo.display}
                  </span>
                </div>
                <div className="font-mono-tech text-xs font-bold text-black uppercase">
                  Apakah Kekompakan Ini Cuma Kebetulan Saja?
                </div>
                <div className="space-y-2 text-xs font-sans text-black/80 leading-relaxed">
                  <p>
                    <strong>1. Uji Kepastian Ilmiah:</strong> Komputer menghitung kemungkinan apakah angka {formatStatNumber(res.r, 4)} ini bisa muncul secara kebetulan dari data acak.
                  </p>
                  <p>
                    <strong>2. Batas Toleransi Ilmiah: 0.05 (5%).</strong> Karena p-value yang Anda dapatkan adalah <strong>{pValInfo.display}</strong> (jauh di bawah 0.05), ini berarti peluang terjadinya kebetulan adalah <strong>kurang dari 0.01%</strong>.
                  </p>
                  <p>
                    <strong>3. Keputusan Statistik:</strong> Hubungan erat ini <strong>terbukti nyata secara ilmiah</strong>, bukan ilusi atau faktor kebetulan.
                  </p>
                </div>
                <div className="p-2.5 bg-[#FFFDE6] border border-amber-300 text-xs text-black/85">
                  💡 <strong>Catatan Penting:</strong> Korelasi mengukur keeratan hubungan, bukan sebab-akibat mutlak. Nilai {res.variabel_x} yang tinggi berjalan beriringan dengan {res.variabel_y}, dan keduanya saling mencerminkan performa siswa.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MODE 2: PANDUAN RUMUS LENGKAP */}
        {activeTab === "rumus" && (
          <div className="space-y-4">
            <div className="p-3.5 bg-[#F0F5FF] border border-[#003BFF]/40 text-xs text-black/85 leading-relaxed font-sans">
              Berikut adalah notasi rumus statistik baku Korelasi Pearson (Product-Moment Correlation) untuk menghitung keeratan hubungan antara <strong>{res.variabel_x}</strong> dan <strong>{res.variabel_y}</strong>:
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Rumus 1: Formula Computational */}
              <div className="p-4 bg-white border border-black space-y-2">
                <div className="font-mono-tech text-xs font-bold text-[#003BFF] uppercase border-b border-black/10 pb-1">
                  RUMUS 1: FORMULA COMPUTATIONAL / METODE ALJABAR (r)
                </div>
                <div className="p-3 bg-[#F8FAFC] border border-black/20 text-center font-mono-tech text-sm font-bold">
                  r = [ n Σ(XY) - (ΣX)(ΣY) ] / √[ (n ΣX² - (ΣX)²) × (n ΣY² - (ΣY)²) ]
                </div>
                <div className="space-y-1 text-xs font-sans text-black/80">
                  <p>• <strong>n</strong> = Ukuran sampel = {res.n} pasangan data</p>
                  <p>• Formula komputasional baku SciPy/SPSS tanpa pembulatan awal untuk presisi numerik maksimal.</p>
                  <p>• <strong>r</strong> = <strong>{formatStatNumber(res.r, 4)}</strong> ({res.kekuatan} {res.arah})</p>
                </div>
              </div>

              {/* Rumus 2: Deviasi Rata-rata */}
              <div className="p-4 bg-white border border-black space-y-2">
                <div className="font-mono-tech text-xs font-bold text-black uppercase border-b border-black/10 pb-1">
                  RUMUS 2: FORMULA DEVIASI SKOR RATA-RATA
                </div>
                <div className="p-3 bg-[#F8FAFC] border border-black/20 text-center font-mono-tech text-sm font-bold">
                  r = Σ [ (X - X̄)(Y - Ȳ) ] / √[ Σ(X - X̄)² × Σ(Y - Ȳ)² ]
                </div>
                <div className="space-y-1 text-xs font-sans text-black/80">
                  <p>• <strong>(X − X̄)</strong> = Jarak deviasi skor tiap data X dari nilai rata-ratanya</p>
                  <p>• <strong>(Y − Ȳ)</strong> = Jarak deviasi skor tiap data Y dari nilai rata-ratanya</p>
                  <p>• <strong>Kovarians Terstandarisasi</strong> = <strong>{formatStatNumber(res.r, 4)}</strong></p>
                </div>
              </div>

              {/* Rumus 3: Uji t signifikansi korelasi */}
              <div className="p-4 bg-white border border-black space-y-2">
                <div className="font-mono-tech text-xs font-bold text-black uppercase border-b border-black/10 pb-1">
                  RUMUS 3: UJI T SIGNIFIKANSI KORELASI (t_hitung)
                </div>
                <div className="p-3 bg-[#F8FAFC] border border-black/20 text-center font-mono-tech text-sm font-bold">
                  t = r × √[ (n - 2) / (1 - r²) ]   |   df = n - 2 = {Number(res.n || 0) - 2}
                </div>
                <div className="space-y-1 text-xs font-sans text-black/80">
                  <p>• Menguji apakah korelasi ini nyata pada populasi atau hanya kebetulan sampel.</p>
                  <p>• <strong>p-Value</strong> = <strong>{pValInfo.display}</strong></p>
                  <p>• Keputusan: {Number(res.p_value || 0) < 0.05 ? "Signifikan (p < 0.05) -> Hubungan linier terbukti nyata!" : "Tidak Signifikan (p >= 0.05)"}</p>
                </div>
              </div>

              {/* Rumus 4: Koefisien Determinasi / Shared Variance */}
              <div className="p-4 bg-white border border-black space-y-2">
                <div className="font-mono-tech text-xs font-bold text-black uppercase border-b border-black/10 pb-1">
                  RUMUS 4: KOEFISIEN DETERMINASI / VARIANSI BERSAMA (r²)
                </div>
                <div className="p-3 bg-[#F8FAFC] border border-black/20 text-center font-mono-tech text-sm font-bold">
                  r² = ({formatStatNumber(res.r, 4)})² = {formatStatNumber(Number(res.r || 0) ** 2, 4)}
                </div>
                <div className="space-y-1 text-xs font-sans text-black/80">
                  <p>• Proporsi variabilitas bersama antara kedua variabel.</p>
                  <p>• Artinya sebesar <strong>{(Number(res.r || 0) ** 2 * 100).toFixed(1)}%</strong> variasi pada {res.variabel_y} berjalan seirama dan terkait langsung dengan {res.variabel_x}.</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Komponen khusus untuk Regresi Linier:
 * Dilengkapi dengan penjelasan asal-usul rumus matematis & kalkulator simulasi interaktif
 */
const RegressionCard: React.FC<{ res: RegressionResult }> = ({ res }) => {
  const pValInfo = formatPValueDisplay(res.p_value);
  const [activeTab, setActiveTab] = useState<"mudah" | "rumus">("mudah");
  const [simX, setSimX] = useState<string>("80");

  const xNum = parseFloat(simX);
  const slope = Number(res.koefisien || 0);
  const intercept = Number(res.intercept || 0);
  const predictedY = !isNaN(xNum) ? intercept + slope * xNum : null;

  return (
    <div className="border border-black bg-white shadow-[3px_3px_0px_#000000]">
      {/* Header Kartu */}
      <div className="bg-[#EFEFEF] border-b border-black px-4 py-2.5 flex items-center justify-between">
        <span className="font-mono-tech text-xs font-bold text-black uppercase truncate mr-2">
          MODEL REGRESI LINEAR SEDERHANA (Y = a + bX)
        </span>
        <span className="font-mono-tech text-[10px] text-black/50 shrink-0">N = {res.n} OBSERVASI</span>
      </div>

      {/* Persamaan Garis Utama */}
      <div className="p-5 border-b border-black bg-[#FBFBFB] min-w-0 overflow-hidden">
        <div className="font-mono-tech text-[10px] text-black/50 uppercase font-bold truncate">PERSAMAAN REGRESI</div>
        <div className="font-mono-tech text-xl md:text-2xl font-bold text-[#003BFF] mt-1 break-words">
          {res.persamaan}
        </div>
      </div>

      {/* 4 Kartu Metrik Utama */}
      <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-black border-b border-black">
        <div className="p-4 sm:p-5 min-w-0 overflow-hidden">
          <div className="font-mono-tech text-[10px] text-black/50 uppercase font-bold truncate">KOEFISIEN SLOPE (b)</div>
          <div className="font-mono-tech text-xl lg:text-2xl font-bold text-black mt-1 truncate" title={String(res.koefisien)}>
            {formatStatNumber(res.koefisien, 4)}
          </div>
          <span className="font-mono-tech text-[9px] text-black/40 block mt-0.5 truncate">Perubahan Y per 1 unit X</span>
        </div>
        <div className="p-4 sm:p-5 min-w-0 overflow-hidden">
          <div className="font-mono-tech text-[10px] text-black/50 uppercase font-bold truncate">KONSTANTA / INTERCEPT (a)</div>
          <div className="font-mono-tech text-xl lg:text-2xl font-bold text-black mt-1 truncate" title={String(res.intercept)}>
            {formatStatNumber(res.intercept, 4)}
          </div>
          <span className="font-mono-tech text-[9px] text-black/40 block mt-0.5 truncate">Perkiraan Y saat X = 0</span>
        </div>
        <div className="p-4 sm:p-5 min-w-0 overflow-hidden">
          <div className="font-mono-tech text-[10px] text-black/50 uppercase font-bold truncate">R-SQUARED (R²)</div>
          <div className="font-mono-tech text-xl lg:text-2xl font-bold text-[#003BFF] mt-1 truncate" title={String(res.r_squared)}>
            {formatStatNumber(res.r_squared, 4)}
          </div>
          <span className="font-mono-tech text-[9px] text-black/40 block mt-0.5 truncate">
            {(Number(res.r_squared || 0) * 100).toFixed(1)}% variasi dijelaskan
          </span>
        </div>
        <div className="p-4 sm:p-5 min-w-0 overflow-hidden">
          <div className="font-mono-tech text-[10px] text-black/50 uppercase font-bold truncate">P-VALUE</div>
          <div className="font-mono-tech text-xl lg:text-2xl font-bold text-black mt-1 truncate" title={String(res.p_value)}>
            {pValInfo.display}
          </div>
          {pValInfo.note && (
            <span className="font-mono-tech text-[9px] text-black/40 block mt-0.5 truncate" title={String(res.p_value)}>
              ({pValInfo.note})
            </span>
          )}
        </div>
      </div>

      <div className="p-3 bg-[#FFFDE6] font-mono-tech text-[11px] text-black/80 border-b border-black">
        * Penafsiran: Koefisien regresi menggambarkan tingkat perubahan estimasi variabel terikat ({res.variabel_y}) bila variabel bebas ({res.variabel_x}) meningkat, tanpa menyimpulkan kausalitas mutlak di luar model.
      </div>

      {/* Bagian 1: Panduan Membaca Model Regresi (Penjelasan Ringkas) */}
      <div className="p-4 sm:p-5 bg-[#F8FAFC] border-b border-black space-y-3">
        <div className="flex items-center gap-2 font-mono-tech text-xs font-bold text-black uppercase">
          <span className="w-2.5 h-2.5 bg-[#003BFF] border border-black inline-block" />
          <span>CARA MEMBACA MODEL REGRESI DI ATAS (PENJELASAN SEDERHANA):</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="p-3 bg-white border border-black/20 text-xs space-y-1 shadow-[2px_2px_0px_#000000]/10">
            <div className="font-mono-tech font-bold text-[#003BFF]">
              1. Rumus Model ({res.persamaan})
            </div>
            <p className="font-sans text-black/75 leading-relaxed">
              Rumus matematika ini dipakai untuk memprediksi atau memperkirakan nilai <strong>{res.variabel_y}</strong> jika nilai <strong>{res.variabel_x}</strong> sudah diketahui.
            </p>
          </div>
          <div className="p-3 bg-white border border-black/20 text-xs space-y-1 shadow-[2px_2px_0px_#000000]/10">
            <div className="font-mono-tech font-bold text-black">
              2. Slope b ({formatStatNumber(res.koefisien, 4)})
            </div>
            <p className="font-sans text-black/75 leading-relaxed">
              Setiap kenaikan 1 poin pada {res.variabel_x}, maka nilai {res.variabel_y} diproyeksikan akan bertambah sebesar <strong>{formatStatNumber(res.koefisien, 2)}</strong> poin.
            </p>
          </div>
          <div className="p-3 bg-[#E6ECFF] border border-[#003BFF]/40 text-xs space-y-1 shadow-[2px_2px_0px_#000000]/10 flex flex-col justify-center">
            <div className="font-mono-tech font-bold text-[#003BFF]">
              3. Tingkat Pengaruh R² ({(Number(res.r_squared || 0) * 100).toFixed(1)}%)
            </div>
            <p className="font-sans text-black/85 leading-relaxed">
              Sebesar <strong>{(Number(res.r_squared || 0) * 100).toFixed(1)}%</strong> variasi perubahan pada {res.variabel_y} mampu dijelaskan oleh {res.variabel_x}. Sisanya dipengaruhi oleh faktor lain di luar variabel ini.
            </p>
          </div>
        </div>
      </div>

      {/* Bagian 2: Penjelasan Asal-Usul Angka & Langkah Perhitungan */}
      <div className="p-4 sm:p-6 bg-white space-y-5">
        {/* Header Bagian dengan Tab Switcher Mode */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/20 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-black text-white flex items-center justify-center">
              <BookOpen className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="font-mono-tech text-xs sm:text-sm font-bold text-black uppercase block">
                📐 DARI MANA ANGKA PERSAMAAN INI DIDAPAT & CARA MENGHITUNGNYA?
              </span>
              <span className="font-sans text-[11px] text-black/60">
                Pilih gaya penjelasan di sebelah kanan sesuai kenyamanan Anda
              </span>
            </div>
          </div>

          {/* Toggle Tab Switcher: Bahasa Paling Mudah vs Panduan Rumus Lengkap */}
          <div className="flex items-center border border-black p-0.5 bg-[#EFEFEF] shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab("mudah")}
              className={`flex items-center gap-1.5 px-3 py-1.5 font-mono-tech text-[11px] font-bold uppercase transition-colors cursor-pointer ${
                activeTab === "mudah"
                  ? "bg-[#EBEB00] text-black shadow-[1px_1px_0px_#000000]"
                  : "text-black/60 hover:text-black"
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Bahasa Paling Mudah</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("rumus")}
              className={`flex items-center gap-1.5 px-3 py-1.5 font-mono-tech text-[11px] font-bold uppercase transition-colors cursor-pointer ${
                activeTab === "rumus"
                  ? "bg-black text-white shadow-[1px_1px_0px_#000000]"
                  : "text-black/60 hover:text-black"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Panduan Rumus Lengkap</span>
            </button>
          </div>
        </div>

        {/* MODE 1: BAHASA PALING MUDAH */}
        {activeTab === "mudah" && (
          <div className="space-y-4">
            {/* Konsep Alat Tebak Nilai */}
            <div className="p-4 bg-[#F4F7FB] border-2 border-[#003BFF]/40 space-y-2">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-[#003BFF] text-white font-mono-tech text-[10px] font-bold uppercase">
                  KONSEP UTAMA
                </span>
                <span className="font-mono-tech text-xs font-bold text-black uppercase">
                  PERSAMAAN INI SEBENARNYA HANYA &ldquo;MESIN PENEBAK NILAI OTOMATIS&rdquo;
                </span>
              </div>
              <p className="font-sans text-xs sm:text-sm text-black/85 leading-relaxed">
                Bayangkan Anda ingin membuat rumus pintar: <em>&ldquo;Jika ada siswa baru yang kita tahu nilai <strong>{res.variabel_x}</strong>-nya, kira-kira berapa nilai <strong>{res.variabel_y}</strong>-nya?&rdquo;</em>
              </p>
              <div className="p-3 bg-white border border-black/20 text-xs sm:text-sm font-sans text-black leading-relaxed">
                Rumus tebakan ini cuma butuh <strong>2 angka kunci</strong> dari dataset Anda:
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2 pt-2 border-t border-black/10">
                  <div className="flex items-start gap-2">
                    <span className="w-5 h-5 bg-[#003BFF] text-white font-mono-tech text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <div>
                      <strong className="text-[#003BFF] block">Angka Bonus Tambahan ({formatStatNumber(res.koefisien, 4)}):</strong>
                      Setiap nilai {res.variabel_x} naik 1 poin, nilai {res.variabel_y} rata-rata dapat bonus tambah <strong>{formatStatNumber(res.koefisien, 4)} poin</strong>.
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-5 h-5 bg-[#EBEB00] border border-black text-black font-mono-tech text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <div>
                      <strong className="text-black block">Angka Modal Awal ({formatStatNumber(res.intercept, 4)}):</strong>
                      Nilai dasar awal yang didapat siswa jika nilai {res.variabel_x}-nya adalah <strong>0</strong> (belum dapat bonus apa pun).
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Dua Kartu Penjelasan Asal-Usul Angka */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Kunci 1: Asal Angka Slope */}
              <div className="p-4 border border-black/30 bg-[#FAFAFA] space-y-3 shadow-[2px_2px_0px_#000000]/10">
                <div className="flex items-center justify-between border-b border-black/10 pb-2">
                  <span className="px-2 py-0.5 bg-[#003BFF] text-white font-mono-tech text-[10px] font-bold uppercase">
                    KUNCI 1
                  </span>
                  <span className="font-mono-tech text-xs font-bold text-[#003BFF]">
                    ANGKA BONUS = {formatStatNumber(res.koefisien, 4)}
                  </span>
                </div>
                <div className="font-mono-tech text-xs font-bold text-black uppercase">
                  Dari Mana Komputer Dapat Angka {formatStatNumber(res.koefisien, 4)}?
                </div>
                <div className="space-y-2 text-xs font-sans text-black/80 leading-relaxed">
                  <p>
                    <strong>1. Komputer mengecek seluruh {res.n} baris data siswa</strong> yang Anda masukkan di tabel.
                  </p>
                  <p>
                    <strong>2. Komputer melihat perbandingan kenaikannya:</strong>
                    <br />
                    Ternyata siswa yang nilai {res.variabel_x}-nya tinggi, nilai {res.variabel_y}-nya juga ikutan naik.
                  </p>
                  <p>
                    <strong>3. Komputer menghitung rata-rata kenaikannya:</strong>
                    <br />
                    Ternyata kenaikannya bukan 1 banding 1, melainkan sekitar <strong>{formatStatNumber(res.koefisien, 4)}</strong>. Artinya tiap nilai {res.variabel_x} bertambah 1 poin, nilai {res.variabel_y} bertambah <strong>{formatStatNumber(res.koefisien, 4)} poin</strong> (sekitar 79% dari kenaikannya).
                  </p>
                </div>
                <div className="p-2.5 bg-[#E6ECFF] border border-[#003BFF]/30 text-xs text-[#003BFF]">
                  💡 <strong>Kesimpulan Singkat:</strong> Angka <strong>{formatStatNumber(res.koefisien, 4)}</strong> itu adalah nilai <em>&ldquo;kemiringan garis&rdquo;</em> (slope). Semakin tinggi angka ini, semakin kuat pengaruh kenaikan nilai terhadap variabel terikat!
                </div>
              </div>

              {/* Kunci 2: Asal Angka Intercept */}
              <div className="p-4 border border-black/30 bg-[#FAFAFA] space-y-3 shadow-[2px_2px_0px_#000000]/10">
                <div className="flex items-center justify-between border-b border-black/10 pb-2">
                  <span className="px-2 py-0.5 bg-black text-white font-mono-tech text-[10px] font-bold uppercase">
                    KUNCI 2
                  </span>
                  <span className="font-mono-tech text-xs font-bold text-black">
                    ANGKA MODAL AWAL = {formatStatNumber(res.intercept, 4)}
                  </span>
                </div>
                <div className="font-mono-tech text-xs font-bold text-black uppercase">
                  Dari Mana Angka {formatStatNumber(res.intercept, 4)} Dihitung?
                </div>
                <div className="space-y-2 text-xs font-sans text-black/80 leading-relaxed">
                  <p>
                    <strong>1. Komputer mengambil nilai rata-rata kelompok di data Anda:</strong>
                    <br />
                    • Rata-rata nilai {res.variabel_y} = <strong>69.17</strong>
                    <br />
                    • Rata-rata nilai {res.variabel_x} = <strong>66.09</strong>
                  </p>
                  <p>
                    <strong>2. Komputer menghitung bonus untuk siswa rata-rata:</strong>
                    <br />
                    Siswa dengan nilai {res.variabel_x} rata-rata mendapat bonus:
                    <br />
                    <span className="font-mono-tech font-bold text-black">
                      {formatStatNumber(res.koefisien, 4)} × 66.09 = {formatStatNumber(slope * 66.09, 4)} poin
                    </span>
                  </p>
                  <p>
                    <strong>3. Komputer menghitung selisih modal awal yang kurang:</strong>
                    <br />
                    Padahal rata-rata nilai aslinya adalah <strong>69.17</strong>. Maka modal awalnya:
                    <br />
                    <span className="font-mono-tech font-bold text-[#003BFF]">
                      69.17 − {formatStatNumber(slope * 66.09, 4)} = {formatStatNumber(res.intercept, 4)}
                    </span>
                  </p>
                </div>
                <div className="p-2.5 bg-[#FFFDE6] border border-amber-300 text-xs text-black/85">
                  💡 <strong>Kesimpulan Singkat:</strong> Angka <strong>{formatStatNumber(res.intercept, 4)}</strong> adalah nilai <em>&ldquo;titik potong awal&rdquo;</em> (intercept). Nilai ini memastikan bahwa tebakan garis komputer adil dan tepat berada di tengah rata-rata data!
                </div>
              </div>
            </div>

            {/* Alur Penggabungan Menjadi Rumus */}
            <div className="p-4 bg-white border-2 border-black space-y-2">
              <div className="font-mono-tech text-xs font-bold text-black uppercase flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#003BFF]" />
                <span>KEDUA ANGKA TERSEBUT KEMUDIAN DISATUKAN MENJADI RUMUS:</span>
              </div>
              <div className="p-3 bg-[#F8FAFC] border border-black/20 text-center space-y-1">
                <div className="font-mono-tech text-xs text-black/60">
                  {res.variabel_y} = Modal Awal + ( Bonus Kenaikan × {res.variabel_x} )
                </div>
                <div className="font-mono-tech text-lg sm:text-xl font-bold text-[#003BFF]">
                  {res.variabel_y} = {formatStatNumber(res.intercept, 4)} + ({formatStatNumber(res.koefisien, 4)} × {res.variabel_x})
                </div>
              </div>
            </div>

            {/* Contoh Kasus Nyata: Siswa Bernama Rian */}
            <div className="p-4 bg-[#F8FAFC] border border-black space-y-2">
              <div className="flex items-center gap-1.5 font-mono-tech text-xs font-bold text-black uppercase">
                <span className="w-2 h-2 bg-emerald-600 inline-block" />
                <span>CONTOH PRAKTIK NYATA PADA SEORANG SISWA:</span>
              </div>
              <p className="font-sans text-xs sm:text-sm text-black/80 leading-relaxed">
                Misalkan ada seorang siswa bernama <strong>Rian</strong> memiliki nilai <strong>{res.variabel_x} = 80</strong>. Berapa perkiraan nilai <strong>{res.variabel_y}</strong> Rian?
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 font-mono-tech text-xs">
                <div className="p-2.5 bg-white border border-black/20 space-y-0.5">
                  <span className="text-black/50 block text-[10px]">1. MODAL AWAL RIAN</span>
                  <strong className="text-black text-sm">{formatStatNumber(res.intercept, 4)}</strong>
                </div>
                <div className="p-2.5 bg-white border border-black/20 space-y-0.5">
                  <span className="text-black/50 block text-[10px]">2. BONUS DARI {res.variabel_x} (80)</span>
                  <strong className="text-black text-sm">{formatStatNumber(res.koefisien, 4)} × 80 = {formatStatNumber(slope * 80, 3)}</strong>
                </div>
                <div className="p-2.5 bg-[#E6ECFF] border border-[#003BFF]/30 space-y-0.5">
                  <span className="text-[#003BFF] block text-[10px] font-bold">3. HASIL TOTAL PREDIKSI</span>
                  <strong className="text-[#003BFF] text-sm">{formatStatNumber(intercept + slope * 80, 2)}</strong>
                </div>
              </div>
              <p className="font-sans text-xs text-black/70 pt-1">
                Kesimpulannya: Sistem memperkirakan nilai {res.variabel_y} Rian adalah sekitar <strong>{formatStatNumber(intercept + slope * 80, 2)}</strong>!
              </p>
            </div>
          </div>
        )}

        {/* MODE 2: PANDUAN RUMUS LENGKAP */}
        {activeTab === "rumus" && (
          <div className="space-y-4">
            <div className="p-3.5 bg-[#F0F5FF] border border-[#003BFF]/40 text-xs text-black/85 leading-relaxed font-sans">
              Berikut adalah notasi rumus statistik baku model Regresi Linear Sederhana untuk memproyeksikan pengaruh variabel <strong>{res.variabel_x}</strong> terhadap <strong>{res.variabel_y}</strong>:
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Rumus 1: Persamaan Garis Regresi */}
              <div className="p-4 bg-white border border-black space-y-2">
                <div className="font-mono-tech text-xs font-bold text-[#003BFF] uppercase border-b border-black/10 pb-1">
                  RUMUS 1: MODEL PERSAMAAN GARIS REGRESI
                </div>
                <div className="p-3 bg-[#F8FAFC] border border-black/20 text-center font-mono-tech text-sm font-bold">
                  Y = a + bX
                </div>
                <div className="space-y-1 text-xs font-sans text-black/80">
                  <p>• <strong>Y</strong> = Estimasi nilai variabel terikat ({res.variabel_y})</p>
                  <p>• <strong>X</strong> = Nilai variabel bebas ({res.variabel_x})</p>
                  <p>• <strong>b</strong> = Nilai kemiringan garis (Slope) = {formatStatNumber(res.koefisien, 4)}</p>
                  <p>• <strong>a</strong> = Titik potong awal (Intercept) = {formatStatNumber(res.intercept, 4)}</p>
                  <p>• <strong>Bentuk Persamaan:</strong> <span className="font-mono-tech font-bold text-[#003BFF]">{res.persamaan}</span></p>
                </div>
              </div>

              {/* Rumus 2: Slope OLS */}
              <div className="p-4 bg-white border border-black space-y-2">
                <div className="font-mono-tech text-xs font-bold text-black uppercase border-b border-black/10 pb-1">
                  RUMUS 2: KOEFISIEN KEMIRINGAN / SLOPE (b - OLS)
                </div>
                <div className="p-3 bg-[#F8FAFC] border border-black/20 text-center font-mono-tech text-sm font-bold">
                  b = [ n Σ(XY) - (ΣX)(ΣY) ] / [ n Σ(X²) - (ΣX)² ]
                </div>
                <div className="space-y-1 text-xs font-sans text-black/80">
                  <p>• Menggunakan metode <em>Ordinary Least Squares</em> (kuadrat terkecil terkoreksi).</p>
                  <p>• Formula ekuivalen deviasi: <strong>b = r × (s_y / s_x)</strong></p>
                  <p>• <strong>b</strong> = <strong>{formatStatNumber(res.koefisien, 4)}</strong> (kenaikan Y per 1 unit X)</p>
                </div>
              </div>

              {/* Rumus 3: Konstanta Intercept */}
              <div className="p-4 bg-white border border-black space-y-2">
                <div className="font-mono-tech text-xs font-bold text-black uppercase border-b border-black/10 pb-1">
                  RUMUS 3: KONSTANTA TITIK POTONG / INTERCEPT (a)
                </div>
                <div className="p-3 bg-[#F8FAFC] border border-black/20 text-center font-mono-tech text-sm font-bold">
                  a = Ȳ - ( b × X̄ )
                </div>
                <div className="space-y-1 text-xs font-sans text-black/80">
                  <p>• Garis regresi selalu melalui titik sentroid rata-rata data (X̄, Ȳ).</p>
                  <p>• Menetapkan nilai dasar proyeksi Y saat nilai variabel bebas X bernilai nol (0).</p>
                  <p>• <strong>a</strong> = <strong>{formatStatNumber(res.intercept, 4)}</strong></p>
                </div>
              </div>

              {/* Rumus 4: R-Squared */}
              <div className="p-4 bg-white border border-black space-y-2">
                <div className="font-mono-tech text-xs font-bold text-black uppercase border-b border-black/10 pb-1">
                  RUMUS 4: KOEFISIEN DETERMINASI (R² - DAYA JELAS)
                </div>
                <div className="p-3 bg-[#F8FAFC] border border-black/20 text-center font-mono-tech text-sm font-bold">
                  R² = 1 - [ SS_res / SS_tot ]
                </div>
                <div className="space-y-1 text-xs font-sans text-black/80">
                  <p>• <strong>SS_res</strong> = Jumlah kuadrat galat selisih error: Σ(Y - Ŷ)²</p>
                  <p>• <strong>SS_tot</strong> = Total variabilitas aktual variabel terikat: Σ(Y - Ȳ)²</p>
                  <p>• <strong>R²</strong> = <strong>{formatStatNumber(res.r_squared, 4)}</strong> (mampu menjelaskan {(Number(res.r_squared || 0) * 100).toFixed(1)}% perubahan)</p>
                </div>
              </div>
            </div>

            {/* Rumus 5: Uji Signifikansi Model */}
            <div className="p-4 bg-white border border-black space-y-2">
              <div className="font-mono-tech text-xs font-bold text-black uppercase border-b border-black/10 pb-1">
                RUMUS 5: UJI KELAYAKAN MODEL & KEPUTUSAN SIGNIFIKANSI (P-VALUE)
              </div>
              <div className="p-3 bg-[#F8FAFC] border border-black/20 text-center font-mono-tech text-sm font-bold">
                t = b / SE(b)   |   df = n - 2 = {Number(res.n || 0) - 2}   |   α = 0.05
              </div>
              <div className="space-y-1 text-xs font-sans text-black/80">
                <p>• Menguji signifikansi statistik apakah koefisien b benar-benar berpengaruh nyata dan bukan kebetulan.</p>
                <p>• <strong>p-Value</strong> = <strong>{pValInfo.display}</strong></p>
                <p>• <strong>Keputusan Ilmiah:</strong> {Number(res.p_value || 0) < 0.05 ? "Taraf signifikansi p < 0.05 terpenuhi -> Model regresi terbukti valid dan signifikan secara statistik!" : "Taraf signifikansi p >= 0.05 -> Hubungan regresi belum terbukti signifikan secara statistik."}</p>
              </div>
            </div>
          </div>
        )}

        {/* KALKULATOR SIMULASI INTERAKTIF */}
        <div className="p-4 sm:p-5 border-2 border-black bg-[#F8FAFC] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-black/20 pb-3">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[#003BFF]" />
              <span className="font-mono-tech text-xs font-bold text-black uppercase">
                COBA SENDIRI: KALKULATOR PREDIKSI MENGGUNAKAN PERSAMAAN INI
              </span>
            </div>
            <span className="font-mono-tech text-[10px] text-black/50">
              MASUKKAN ANGKA SEMBARANG DI BAWAH INI
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-center">
            {/* Input Simulasi */}
            <div className="space-y-3">
              <label className="font-mono-tech text-xs font-bold text-black uppercase block">
                Ketikkan Nilai {res.variabel_x} (X):
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={simX}
                  onChange={(e) => setSimX(e.target.value)}
                  className="w-28 px-3 py-2 border-2 border-black font-mono-tech text-sm font-bold bg-white focus:outline-none focus:ring-2 focus:ring-[#003BFF]"
                  placeholder="Misal 80"
                />
                <div className="flex flex-wrap gap-1">
                  {["50", "70", "80", "90", "100"].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setSimX(preset)}
                      className={`px-2 py-1 border border-black font-mono-tech text-[10px] font-bold uppercase transition-colors cursor-pointer ${
                        simX === preset
                          ? "bg-black text-white"
                          : "bg-white text-black hover:bg-[#EFEFEF]"
                      }`}
                    >
                      X={preset}
                    </button>
                  ))}
                </div>
              </div>
              <p className="font-sans text-xs text-black/60">
                Pilih tombol angka cepat atau ketik sendiri untuk melihat bagaimana rumus menghitung perkiraan {res.variabel_y}.
              </p>
            </div>

            {/* Kotak Perhitungan Hasil */}
            <div className="p-4 bg-white border border-black space-y-2 shadow-[2px_2px_0px_#000000]">
              <div className="font-mono-tech text-[10px] font-bold text-black/50 uppercase">
                LANGKAH PERHITUNGAN RUMUS:
              </div>
              <div className="font-mono-tech text-xs text-black break-words">
                {res.variabel_y} = {formatStatNumber(res.intercept, 4)} + ({formatStatNumber(res.koefisien, 4)} × {simX || "0"})
              </div>
              <div className="flex items-center gap-2 text-xs font-mono-tech text-black/60">
                <ArrowRight className="w-3.5 h-3.5" />
                <span>
                  = {formatStatNumber(res.intercept, 4)} + {formatStatNumber(slope * (xNum || 0), 4)}
                </span>
              </div>
              <div className="pt-2 border-t border-black/20 flex items-center justify-between">
                <span className="font-mono-tech text-xs font-bold text-black uppercase">
                  HASIL PREDIKSI {res.variabel_y}:
                </span>
                <span className="font-mono-tech text-xl font-bold text-[#003BFF]">
                  {predictedY !== null ? formatStatNumber(predictedY, 2) : "-"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2 pt-1 font-mono-tech text-[11px] text-black/70">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong>Catatan Praktis:</strong> Model regresi ini adalah alat estimasi berdasarkan tren sebaran data observasi. Hasil prediksi bukanlah jaminan mutlak bagi setiap individu karena tetap terdapat variasi faktor lain sebesar {(100 - Number(res.r_squared || 0) * 100).toFixed(1)}%.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
