"use client";

import React, { useState } from "react";
import { PivotChartRenderer } from "./PivotChartRenderer";
import type {
  PivotChartCategory,
  PivotChartConfig,
  PivotChartData,
  PivotChartSubtype,
} from "@/lib/analytics/types";
import {
  BarChart3,
  TrendingUp,
  PieChart,
  AlignLeft,
  AreaChart,
  ScatterChart,
  BarChart2,
  GitMerge,
  Info,
  LayoutGrid,
  X,
} from "lucide-react";

interface InsertChartModalProps {
  open: boolean;
  mode?: "add" | "edit";
  currentConfig: PivotChartConfig;
  chartData: PivotChartData;
  onClose: () => void;
  onConfirm: (nextConfig: PivotChartConfig) => void;
}

interface SubtypeOption {
  id: PivotChartSubtype;
  label: string;
  desc: string;
  bestFor: string;
}

interface CategoryOption {
  id: PivotChartCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  subtypes: SubtypeOption[];
}

const CHART_CATEGORIES: CategoryOption[] = [
  {
    id: "column",
    label: "Column",
    icon: BarChart3,
    subtypes: [
      {
        id: "clustered_column",
        label: "Clustered Column",
        desc: "Grafik batang tegak yang disusun berdampingan untuk tiap kategori.",
        bestFor: "Membandingkan angka antar kategori atau antar waktu secara langsung (misal Produk A vs B vs C per bulan).",
      },
      {
        id: "stacked_column",
        label: "Stacked Column",
        desc: "Grafik batang tegak yang ditumpuk ke atas dalam satu kolom gabungan.",
        bestFor: "Melihat total keseluruhan per kelompok sekaligus melihat seberapa besar porsi penyumbang di dalamnya.",
      },
      {
        id: "stacked_column_100",
        label: "100% Stacked Column",
        desc: "Batang bertumpuk dengan tinggi seragam 100% agar proporsi persennya terlihat jelas.",
        bestFor: "Membandingkan persentase pembagian tiap kategori secara adil meski total angkanya berbeda.",
      },
    ],
  },
  {
    id: "line",
    label: "Line",
    icon: TrendingUp,
    subtypes: [
      {
        id: "line",
        label: "Line",
        desc: "Grafik garis naik-turun yang menghubungkan titik data secara berurutan.",
        bestFor: "Melihat tren kenaikan atau penurunan data dari waktu ke waktu (misal Jan -> Feb -> Mar).",
      },
      {
        id: "line_markers",
        label: "Line with Markers",
        desc: "Grafik garis dengan titik penanda jelas pada setiap posisi angka.",
        bestFor: "Memantau arah tren sekaligus melihat posisi titik nilai satu per satu dengan lebih mudah.",
      },
      {
        id: "stacked_line",
        label: "Stacked Line",
        desc: "Beberapa garis yang ditumpuk untuk memperlihatkan nilai akumulasi bersama.",
        bestFor: "Melihat perubahan total gabungan beberapa kelompok dari waktu ke waktu.",
      },
    ],
  },
  {
    id: "pie",
    label: "Pie",
    icon: PieChart,
    subtypes: [
      {
        id: "pie",
        label: "Pie",
        desc: "Grafik lingkaran berbentuk potongan kue untuk menunjukkan bagian dari keseluruhan.",
        bestFor: "Mengetahui siapa penyumbang porsi persen terbesar vs terkecil dalam satu pandangan.",
      },
      {
        id: "doughnut",
        label: "Doughnut",
        desc: "Grafik lingkaran berlubang di tengah seperti donat yang menampilkan porsi persen.",
        bestFor: "Menampilkan pembagian persentase kategori secara modern dan ringkas.",
      },
    ],
  },
  {
    id: "bar",
    label: "Bar",
    icon: AlignLeft,
    subtypes: [
      {
        id: "clustered_bar",
        label: "Clustered Bar",
        desc: "Grafik batang mendatar ke samping yang berdampingan.",
        bestFor: "Membandingkan banyak item atau saat nama kategorinya panjang agar tetap mudah dibaca.",
      },
      {
        id: "stacked_bar",
        label: "Stacked Bar",
        desc: "Batang mendatar yang disambung memanjang untuk menampilkan akumulasi total.",
        bestFor: "Melihat total nilai tiap baris sekaligus kontribusi komponennya secara horizontal.",
      },
      {
        id: "stacked_bar_100",
        label: "100% Stacked Bar",
        desc: "Batang mendatar sepanjang 100% untuk menonjolkan perbandingan persentase.",
        bestFor: "Membandingkan komposisi persen antar kelompok secara seimbang.",
      },
    ],
  },
  {
    id: "area",
    label: "Area",
    icon: AreaChart,
    subtypes: [
      {
        id: "area",
        label: "Area",
        desc: "Grafik garis dengan bagian bawah yang diisi warna penuh.",
        bestFor: "Menonjolkan besarnya volume atau luasan naik-turunnya data dari waktu ke waktu.",
      },
      {
        id: "stacked_area",
        label: "Stacked Area",
        desc: "Beberapa bidang warna ditumpuk bertingkat di atas satu sama lain.",
        bestFor: "Melihat bagaimana porsi volume masing-masing kategori membentuk total keseluruhan.",
      },
    ],
  },
  {
    id: "scatter",
    label: "X Y (Scatter)",
    icon: ScatterChart,
    subtypes: [
      {
        id: "scatter",
        label: "Scatter",
        desc: "Diagram titik-titik pencar yang memetakan dua pasang angka.",
        bestFor: "Mengecek sebaran data atau melihat apakah kenaikan angka pertama diikuti angka kedua.",
      },
    ],
  },
  {
    id: "histogram",
    label: "Histogram",
    icon: BarChart2,
    subtypes: [
      {
        id: "histogram",
        label: "Histogram",
        desc: "Grafik batang yang mengelompokkan data ke dalam rentang-rentang nilai.",
        bestFor: "Melihat di kisaran angka mana data paling banyak menumpuk atau jarang muncul.",
      },
    ],
  },
  {
    id: "combo",
    label: "Combo",
    icon: GitMerge,
    subtypes: [
      {
        id: "column_line",
        label: "Clustered Column - Line",
        desc: "Gabungan batang tegak dan garis tren dalam satu grafik sekaligus.",
        bestFor: "Membandingkan nilai antar grup (batang) sambil mengamati arah tren (garis) secara bersamaan.",
      },
    ],
  },
  {
    id: "treemap",
    label: "Treemap",
    icon: LayoutGrid,
    subtypes: [
      {
        id: "treemap",
        label: "Treemap",
        desc: "Kumpulan kotak berwarna yang besar kecilnya menyesuaikan nilai masing-masing data.",
        bestFor: "Menangkap kategori terbesar (kotak paling luas) hingga terkecil hanya dalam sekali lihat.",
      },
    ],
  },
];

export const InsertChartModal: React.FC<InsertChartModalProps> = ({
  open,
  mode = "add",
  currentConfig,
  chartData,
  onClose,
  onConfirm,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<PivotChartCategory>(
    currentConfig.category
  );
  const [selectedSubtype, setSelectedSubtype] = useState<PivotChartSubtype>(
    currentConfig.subtype
  );
  const [chartTitle, setChartTitle] = useState<string>(currentConfig.title);

  React.useEffect(() => {
    if (open) {
      setSelectedCategory(currentConfig.category);
      setSelectedSubtype(currentConfig.subtype);
      setChartTitle(currentConfig.title);
    }
  }, [open, currentConfig]);

  if (!open) return null;

  const activeCategoryObj =
    CHART_CATEGORIES.find((c) => c.id === selectedCategory) || CHART_CATEGORIES[0];
  const activeSubtypeObj =
    activeCategoryObj.subtypes.find((s) => s.id === selectedSubtype) ||
    activeCategoryObj.subtypes[0];

  const handleCategoryClick = (cat: CategoryOption) => {
    setSelectedCategory(cat.id);
    setSelectedSubtype(cat.subtypes[0].id);
  };

  return (
    <div className="fixed inset-0 z-[90] bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white border-2 border-black shadow-[8px_8px_0px_#000000] w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Modal Header (Persis Excel Insert Chart Dialog) */}
        <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="font-sans text-sm font-semibold text-slate-800">
              {mode === "edit" ? "Ganti Tipe PivotChart" : "Insert Chart · Tambah PivotChart"}
            </span>
            <span className="px-2.5 py-0.5 text-xs font-semibold border-b-2 border-[#217346] text-[#217346]">
              All Charts
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-500 hover:text-black hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12 min-h-[420px]">
          {/* Sidebar Kiri: Kategori Chart */}
          <div className="md:col-span-3 border-b md:border-b-0 md:border-r border-slate-200 bg-[#FAFAFA] py-2">
            {CHART_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const active = cat.id === selectedCategory;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryClick(cat)}
                  className={`w-full px-4 py-2 flex items-center gap-2.5 text-xs font-sans text-left cursor-pointer transition-colors ${
                    active
                      ? "bg-[#D9E1F2] font-bold text-black border-l-4 border-[#003BFF]"
                      : "text-slate-700 hover:bg-slate-200/70 border-l-4 border-transparent"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0 text-slate-600" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* Konten Kanan: Subtypes & Live Preview */}
          <div className="md:col-span-9 p-5 space-y-4 flex flex-col">
            {/* Bar Pilihan Subtype di Atas */}
            <div className="flex flex-wrap items-center gap-2">
              {activeCategoryObj.subtypes.map((sub) => {
                const isSub = sub.id === activeSubtypeObj.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSelectedSubtype(sub.id)}
                    className={`px-3 py-2 border text-xs font-sans transition-all cursor-pointer flex items-center gap-2 ${
                      isSub
                        ? "border-2 border-[#003BFF] bg-blue-50/70 font-bold text-slate-900"
                        : "border-slate-300 bg-white text-slate-700 hover:border-slate-500"
                    }`}
                  >
                    <activeCategoryObj.icon className="w-4 h-4 text-[#003BFF]" />
                    <span>{sub.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Judul Subtype & Input Judul Opsional */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="font-sans text-sm font-semibold text-slate-800">
                {activeSubtypeObj.label}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Judul Grafik:</span>
                <input
                  type="text"
                  value={chartTitle}
                  onChange={(e) => setChartTitle(e.target.value)}
                  className="px-2.5 py-1 border border-slate-300 text-xs bg-white focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            {/* Penjelasan Awam tentang Grafik yang Dipilih */}
            <div className="bg-[#F8FAFF] border border-[#8EA9DB] px-3.5 py-2.5 flex items-start gap-2.5 text-xs font-sans">
              <Info className="w-4 h-4 text-[#003BFF] shrink-0 mt-0.5" />
              <div className="space-y-0.5 text-slate-700 leading-relaxed">
                <p>
                  <strong className="text-slate-900">{activeSubtypeObj.label}:</strong>{" "}
                  {activeSubtypeObj.desc}
                </p>
                <p className="text-[11px] text-slate-600">
                  <span className="font-semibold text-[#003BFF]">Cocok dipakai saat:</span>{" "}
                  {activeSubtypeObj.bestFor}
                </p>
              </div>
            </div>

            {/* Kotak Live Preview PivotChart */}
            <div className="flex-1 border border-slate-300 bg-white p-4 flex flex-col justify-center">
              <PivotChartRenderer
                data={chartData}
                category={selectedCategory}
                subtype={activeSubtypeObj.id}
                title={chartTitle}
                compact
              />
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 bg-[#F4F4F4] border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-1.5 border border-slate-400 bg-white hover:bg-slate-100 text-xs font-sans font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() =>
              onConfirm({
                id: currentConfig.id,
                visible: true,
                inserted: true,
                category: selectedCategory,
                subtype: activeSubtypeObj.id,
                title: chartTitle.trim() || "PivotChart",
              })
            }
            className="px-6 py-1.5 border border-black bg-[#003BFF] text-white hover:bg-black text-xs font-sans font-bold cursor-pointer"
          >
            {mode === "edit" ? "Simpan Perubahan" : "+ Tambah Chart"}
          </button>
        </div>
      </div>
    </div>
  );
};
