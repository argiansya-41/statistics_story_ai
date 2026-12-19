"use client";

import React, { useMemo, useState } from "react";
import { Mascot } from "@/components/ui/Mascot";
import {
  buildWorkspaceDataset,
  parseDelimitedText,
  parseManualGridIntoDataset,
  parseSingleFileCandidates,
} from "@/lib/analytics/datasetParser";
import type { WorkspaceDataset } from "@/lib/analytics/types";
import {
  Upload,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Sparkles,
  Loader2,
  AlertTriangle,
  ArrowRight,
  Table2,
  RefreshCw,
  Trash2,
  CheckCircle2,
} from "lucide-react";

interface SingleDatasetStepProps {
  dataset: WorkspaceDataset | null;
  onSetDataset: (ds: WorkspaceDataset) => void;
  onClearDataset: () => void;
  onLoadSample: () => void;
  onProceedToPivot: () => void;
}

export const SingleDatasetStep: React.FC<SingleDatasetStepProps> = ({
  dataset,
  onSetDataset,
  onClearDataset,
  onLoadSample,
  onProceedToPivot,
}) => {
  // Dua kartu pilihan sumber data, seragam persis dengan DataStep di Analisis Baru
  const [sourceMode, setSourceMode] = useState<"mentah" | "contoh">("mentah");
  const [rawTab, setRawTab] = useState<"unggah" | "gambar" | "ketik">("unggah");
  const [manualMode, setManualMode] = useState<"paste" | "grid">("paste");
  const [showInputArea, setShowInputArea] = useState<boolean>(!dataset);

  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Jika file Excel punya >1 sheet, user pilih 1 sheet saja (maks 1 dataset)
  const [pendingSheets, setPendingSheets] = useState<WorkspaceDataset[] | null>(null);

  // State Ketik / Tempel
  const [pasteName, setPasteName] = useState("Dataset Pivot");
  const [pasteText, setPasteText] = useState("");

  // State Tabel Grid Manual
  const [gridName, setGridName] = useState("Tabel Manual");
  const [gridHeaders, setGridHeaders] = useState<string[]>([
    "Bulan",
    "Produk",
    "Area",
    "Penjualan",
  ]);
  const [gridRows, setGridRows] = useState<string[][]>([
    ["Jan", "Produk A", "Jakarta", "12000000"],
    ["Feb", "Produk B", "Bandung", "15000000"],
    ["Mar", "Produk A", "Surabaya", "13000000"],
  ]);

  React.useEffect(() => {
    if (!dataset) {
      setShowInputArea(true);
    }
  }, [dataset]);

  const emptyCellsCount = useMemo(() => {
    if (!dataset) return 0;
    let empty = 0;
    dataset.rows.forEach((row) => {
      dataset.columns.forEach((col) => {
        const val = row[col];
        if (val === undefined || val === null || String(val).trim() === "") {
          empty += 1;
        }
      });
    });
    return empty;
  }, [dataset]);

  const loadExampleSales = () => {
    const csv = `Bulan,Produk,Area,Penjualan
Jan,Produk A,Jakarta,12000000
Feb,Produk B,Jakarta,11000000
Feb,Produk C,Bandung,15000000
Jan,Produk A,Surabaya,13000000
Mar,Produk B,Surabaya,14000000
Mar,Produk C,Jakarta,17000000
Feb,Produk A,Bandung,20000000
Jan,Produk B,Surabaya,13000000
Mar,Produk C,Surabaya,14000000
Feb,Produk A,Surabaya,17000000
Mar,Produk B,Jakarta,9000000
Mar,Produk C,Bandung,11500000`;
    setPasteText(csv);
    setPasteName("Contoh Penjualan Produk");
    setRawTab("ketik");
    setErrorMsg(null);
  };

  const handleFile = async (file: File) => {
    setIsProcessing(true);
    setErrorMsg(null);
    setUploadSuccess(false);
    setPendingSheets(null);
    setSelectedFile(file);

    try {
      const candidates = await parseSingleFileCandidates(file);
      if (candidates.length === 1) {
        onSetDataset(candidates[0]);
        setUploadSuccess(true);
        setShowInputArea(false);
      } else if (candidates.length > 1) {
        setPendingSheets(candidates);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Gagal memproses berkas yang diunggah.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePasteSubmit = () => {
    setErrorMsg(null);
    if (!pasteText.trim()) {
      setErrorMsg("Area teks data mentah tidak boleh kosong.");
      return;
    }
    try {
      const { headers, rows } = parseDelimitedText(pasteText);
      const ds = buildWorkspaceDataset({
        name: pasteName.trim() || "Dataset Pivot",
        sourceType: "manual",
        headers,
        rows,
      });
      onSetDataset(ds);
      setUploadSuccess(true);
      setShowInputArea(false);
    } catch (err: any) {
      setErrorMsg(err?.message || "Gagal memproses data teks tempel.");
    }
  };

  const handleGridSubmit = () => {
    setErrorMsg(null);
    try {
      const ds = parseManualGridIntoDataset(gridName, gridHeaders, gridRows);
      onSetDataset(ds);
      setUploadSuccess(true);
      setShowInputArea(false);
    } catch (err: any) {
      setErrorMsg(err?.message || "Tabel manual belum valid.");
    }
  };

  const handleClipboardImagePaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith("image/")) {
        const blob = items[i].getAsFile();
        if (blob) {
          e.preventDefault();
          const file = new File([blob], `gambar_tabel_${Date.now()}.png`, {
            type: blob.type || "image/png",
          });
          await handleFile(file);
          return;
        }
      }
    }
  };

  const isExtractingImage = isProcessing && rawTab === "gambar";

  return (
    <div className="space-y-6">
      {/* =========================================================================
          DUA KARTU BESAR: DATA MENTAH & DATA CONTOH PIVOT (SERAGAM ANALISIS BARU)
         ========================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* KARTU 1: INPUT 1 DATASET */}
        <button
          type="button"
          onClick={() => {
            setSourceMode("mentah");
            setShowInputArea(true);
          }}
          className={`p-6 border-2 text-left transition-all relative flex flex-col justify-between cursor-pointer ${
            sourceMode === "mentah"
              ? "border-black bg-white shadow-[6px_6px_0px_#003BFF]"
              : "border-black/30 bg-white/60 hover:bg-white hover:border-black shadow-[3px_3px_0px_#000000]"
          }`}
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 border border-black bg-[#003BFF] text-white flex items-center justify-center font-bold">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              {sourceMode === "mentah" && (
                <span className="font-mono-tech text-[10px] font-bold uppercase px-2 py-0.5 bg-[#003BFF] text-white">
                  MODE TERPILIH
                </span>
              )}
            </div>
            <h3 className="font-mono-tech text-sm font-bold text-black uppercase">
              1. DATA TABEL ANDA (1 DATASET)
            </h3>
            <p className="font-sans text-xs text-black/70 leading-relaxed">
              Ketik, tempel tabel, atau unggah 1 file CSV / Excel (.xlsx, .xls) serta gambar tabel (.png, .jpg) untuk disusun menjadi PivotTable &amp; PivotChart.
            </p>
          </div>
          <div className="font-mono-tech text-[10px] text-black/50 border-t border-black/10 pt-2 mt-4">
            Maks. 10 MB · CSV / Excel &amp; Ekstraksi Gambar AI Vision Otomatis
          </div>
        </button>

        {/* KARTU 2: DATA CONTOH SIMULASI PIVOT */}
        <button
          type="button"
          onClick={() => {
            setSourceMode("contoh");
            setShowInputArea(true);
          }}
          className={`p-6 border-2 text-left transition-all relative flex flex-col justify-between cursor-pointer ${
            sourceMode === "contoh"
              ? "border-black bg-white shadow-[6px_6px_0px_#003BFF]"
              : "border-black/30 bg-white/60 hover:bg-white hover:border-black shadow-[3px_3px_0px_#000000]"
          }`}
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 border border-black bg-[#EBEB00] text-black flex items-center justify-center font-bold">
                <Table2 className="w-5 h-5" />
              </div>
              {sourceMode === "contoh" && (
                <span className="font-mono-tech text-[10px] font-bold uppercase px-2 py-0.5 bg-[#003BFF] text-white">
                  MODE TERPILIH
                </span>
              )}
            </div>
            <h3 className="font-mono-tech text-sm font-bold text-black uppercase">
              2. DATA CONTOH SIAP COBA (SIMULASI PIVOT)
            </h3>
            <p className="font-sans text-xs text-black/70 leading-relaxed">
              Belum menyiapkan berkas Excel atau CSV? Gunakan 1 dataset contoh bawaan (Bulan, Produk, Area, Penjualan) untuk langsung mencoba fitur PivotTable &amp; Insert Chart.
            </p>
          </div>
          <div className="font-mono-tech text-[10px] text-black/50 border-t border-black/10 pt-2 mt-4">
            Langsung Terpasang · 12 Baris × 4 Kolom Siap Pivot
          </div>
        </button>
      </div>

      {/* =========================================================================
          AREA KONTEN MODE 1: INPUT DATA MENTAH (SERAGAM DATASTEP.TSX)
         ========================================================================= */}
      {showInputArea && sourceMode === "mentah" && (
        <div
          className="border border-black bg-white p-6 shadow-[6px_6px_0px_#000000] space-y-6"
          onPaste={rawTab === "gambar" ? handleClipboardImagePaste : undefined}
        >
          {/* Tiga Tab + Contoh Cepat */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black pb-4">
            <div className="flex flex-wrap border border-black bg-[#F4F4F4] divide-x divide-black font-mono-tech text-xs font-bold">
              <button
                type="button"
                onClick={() => setRawTab("unggah")}
                className={`px-4 py-2 flex items-center gap-2 transition-colors cursor-pointer ${
                  rawTab === "unggah" ? "bg-black text-white" : "hover:bg-[#EBEB00] text-black"
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Unggah Berkas (CSV / Excel)</span>
              </button>
              <button
                type="button"
                onClick={() => setRawTab("gambar")}
                className={`px-4 py-2 flex items-center gap-2 transition-colors cursor-pointer ${
                  rawTab === "gambar" ? "bg-black text-white" : "hover:bg-[#EBEB00] text-black"
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5 text-[#003BFF]" />
                <span className="flex items-center gap-1">
                  <span>Upload Gambar Tabel</span>
                  <span className="bg-[#EBEB00] text-black text-[9px] px-1 py-0.2 border border-black">
                    AI VISION
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => setRawTab("ketik")}
                className={`px-4 py-2 flex items-center gap-2 transition-colors cursor-pointer ${
                  rawTab === "ketik" ? "bg-black text-white" : "hover:bg-[#EBEB00] text-black"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Ketik / Tempel Data</span>
              </button>
            </div>

            <div className="flex items-center gap-2 font-mono-tech text-xs">
              <span className="text-black/60 font-bold hidden sm:inline">CONTOH CEPAT:</span>
              <button
                type="button"
                onClick={loadExampleSales}
                className="px-2.5 py-1 border border-black bg-white hover:bg-[#EBEB00] transition-colors font-bold text-[11px] cursor-pointer"
              >
                + Data Penjualan (Pivot)
              </button>
            </div>
          </div>

          {/* Pemilih 1 Sheet jika Excel punya >1 Sheet */}
          {pendingSheets && (
            <div className="border-2 border-[#003BFF] bg-[#F0F5FF] p-4 space-y-3">
              <div className="font-mono-tech text-xs font-bold text-[#003BFF] uppercase">
                BERKAS EXCEL MEMILIKI {pendingSheets.length} SHEET — PILIH 1 SHEET SAJA:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {pendingSheets.map((sh, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      onSetDataset(sh);
                      setPendingSheets(null);
                      setUploadSuccess(true);
                      setShowInputArea(false);
                    }}
                    className="p-3 border border-black bg-white hover:bg-[#EBEB00] text-left cursor-pointer transition-colors"
                  >
                    <div className="font-mono-tech text-xs font-bold text-black">
                      {sh.sheetName || sh.name}
                    </div>
                    <div className="font-sans text-[11px] text-black/60 mt-0.5">
                      {sh.rowCount} baris · {sh.colCount} kolom
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TAB 1: UNGGAH BERKAS CSV / EXCEL */}
          {rawTab === "unggah" && (
            <div
              onDragEnter={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setDragActive(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]);
              }}
              className={`border-2 border-dashed p-8 md:p-12 text-center transition-all ${
                dragActive
                  ? "border-[#003BFF] bg-[#003BFF]/10 scale-[1.01]"
                  : errorMsg
                  ? "border-[#FF2E2E] bg-[#FF2E2E]/5"
                  : isProcessing
                  ? "border-[#003BFF] bg-[#003BFF]/5 animate-pulse"
                  : "border-black bg-[#FBFBFB] hover:bg-white"
              }`}
            >
              <div className="mb-4">
                <Mascot
                  character="sigi"
                  pose={isProcessing || dragActive ? "charge" : uploadSuccess ? "cheer" : "idle"}
                  face={isProcessing || dragActive ? "wow" : uploadSuccess ? "happy" : "smile"}
                  className="w-16 h-16 mx-auto"
                  interactive
                />
              </div>

              <div className="space-y-2">
                <div className="font-mono-tech text-sm font-bold text-black uppercase">
                  {isProcessing
                    ? "Sedang Membaca Data Berkas..."
                    : dragActive
                    ? "Lepaskan berkas di sini sekarang!"
                    : uploadSuccess && selectedFile
                    ? `Berkas "${selectedFile.name}" Berhasil Dibaca!`
                    : "Tarik & Lepas 1 Berkas CSV, Excel, atau Gambar di Sini"}
                </div>
                <p className="font-sans text-xs text-black/60 max-w-md mx-auto">
                  Mendukung format .CSV, .XLSX, .XLS, serta Gambar (.PNG, .JPG, .JPEG, .WEBP) hingga 10 MB (1 dataset aktif).
                </p>
              </div>

              {!isProcessing && (
                <div className="mt-5">
                  <label className="inline-flex items-center gap-2 px-5 py-2.5 bg-black text-white font-mono-tech text-xs font-bold border border-black hover:bg-[#003BFF] transition-colors cursor-pointer shadow-[3px_3px_0px_#000000]">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Pilih Berkas dari Komputer</span>
                    <input
                      type="file"
                      accept=".csv,.tsv,.xlsx,.xls,.json,.png,.jpg,.jpeg,.webp,image/*"
                      onChange={(e) => {
                        if (e.target.files?.[0]) {
                          handleFile(e.target.files[0]);
                          e.target.value = "";
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              )}

              {isProcessing && (
                <div className="mt-5 flex items-center justify-center gap-2 font-mono-tech text-xs text-[#003BFF] font-bold">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memproses Dataset untuk PivotTable...</span>
                </div>
              )}

              {errorMsg && (
                <div className="mt-4 border border-[#FF2E2E] bg-[#FF2E2E]/10 p-3 font-mono-tech text-xs text-[#C40000] inline-flex items-center gap-2 max-w-lg mx-auto">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: UPLOAD GAMBAR TABEL (AI VISION) */}
          {rawTab === "gambar" && (
            <div
              onDragEnter={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setDragActive(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]);
              }}
              className={`border-2 border-dashed p-8 md:p-12 text-center transition-all ${
                dragActive
                  ? "border-[#003BFF] bg-[#003BFF]/10 scale-[1.01]"
                  : errorMsg
                  ? "border-[#FF2E2E] bg-[#FF2E2E]/5"
                  : isExtractingImage
                  ? "border-[#003BFF] bg-[#003BFF]/5 animate-pulse"
                  : "border-black bg-[#FBFBFB] hover:bg-white"
              }`}
            >
              <div className="mb-4">
                <Mascot
                  character="sigi"
                  pose={isExtractingImage || dragActive ? "charge" : "idle"}
                  face={isExtractingImage || dragActive ? "wow" : "smile"}
                  className="w-16 h-16 mx-auto"
                  interactive
                />
              </div>

              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#EBEB00] border border-black font-mono-tech text-[10px] font-bold uppercase mb-1">
                  <Sparkles className="w-3 h-3 text-[#003BFF]" />
                  <span>EKSTRAKSI TABEL OTOMATIS BERBASIS AI VISION</span>
                </div>
                <div className="font-mono-tech text-sm font-bold text-black uppercase">
                  {isExtractingImage
                    ? "AI Vision Sedang Mengekstrak Data Tabel dari Gambar..."
                    : "Tarik & Lepas Foto atau Screenshot Tabel (atau Ctrl+V)"}
                </div>
                <p className="font-sans text-xs text-black/60 max-w-lg mx-auto">
                  Unggah foto hasil cetak atau tangkapan layar tabel dokumen (.png, .jpg, .jpeg, .webp). AI akan mengubahnya menjadi 1 dataset siap PivotTable.
                </p>
              </div>

              {!isExtractingImage && (
                <div className="mt-5">
                  <label className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#003BFF] text-white font-mono-tech text-xs font-bold border border-black hover:bg-black transition-colors cursor-pointer shadow-[3px_3px_0px_#000000]">
                    <ImageIcon className="w-4 h-4 text-[#EBEB00]" />
                    <span>Pilih Gambar Tabel dari Komputer</span>
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,image/*"
                      onChange={(e) => {
                        if (e.target.files?.[0]) {
                          handleFile(e.target.files[0]);
                          e.target.value = "";
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              )}

              {isExtractingImage && (
                <div className="mt-5 flex items-center justify-center gap-2 font-mono-tech text-xs text-[#003BFF] font-bold">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>AI Vision sedang membaca tabel &amp; mengonversi angka...</span>
                </div>
              )}

              {errorMsg && (
                <div className="mt-4 border border-[#FF2E2E] bg-[#FF2E2E]/10 p-3 font-mono-tech text-xs text-[#C40000] inline-flex items-center gap-2 max-w-lg mx-auto">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: KETIK / TEMPEL DATA */}
          {rawTab === "ketik" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setManualMode("paste")}
                  className={`px-3 py-1.5 font-mono-tech text-xs font-bold border border-black cursor-pointer ${
                    manualMode === "paste" ? "bg-[#EBEB00] text-black" : "bg-white text-black/70"
                  }`}
                >
                  A. Tempel Teks CSV / Excel
                </button>
                <button
                  type="button"
                  onClick={() => setManualMode("grid")}
                  className={`px-3 py-1.5 font-mono-tech text-xs font-bold border border-black cursor-pointer flex items-center gap-1.5 ${
                    manualMode === "grid" ? "bg-[#EBEB00] text-black" : "bg-white text-black/70"
                  }`}
                >
                  <Table2 className="w-3.5 h-3.5" />
                  <span>B. Ketik di Tabel Grid</span>
                </button>
              </div>

              {manualMode === "paste" ? (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex-1">
                      <label className="block font-mono-tech text-xs font-bold uppercase mb-1">
                        NAMA DATASET:
                      </label>
                      <input
                        type="text"
                        value={pasteName}
                        onChange={(e) => setPasteName(e.target.value)}
                        className="w-full sm:w-80 px-3 py-1.5 border border-black font-mono-tech text-xs focus:outline-none"
                      />
                    </div>
                    <div className="font-mono-tech text-[11px] text-black/50">
                      Baris pertama otomatis dianggap sebagai judul kolom (header).
                    </div>
                  </div>

                  <textarea
                    rows={7}
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    placeholder={`Bulan,Produk,Area,Penjualan\nJan,Produk A,Jakarta,12000000\nFeb,Produk B,Bandung,15000000`}
                    className="w-full p-4 border border-black font-mono-tech text-xs bg-[#FBFBFB] focus:bg-white focus:outline-none leading-relaxed"
                  />

                  {errorMsg && (
                    <div className="border border-[#FF2E2E] bg-[#FF2E2E]/10 p-3 font-mono-tech text-xs text-[#C40000] flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handlePasteSubmit}
                      className="px-6 py-2.5 bg-black text-white font-mono-tech text-xs font-bold hover:bg-[#003BFF] transition-colors flex items-center gap-2 shadow-[3px_3px_0px_#000000] cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#EBEB00]" />
                      <span>Muat &amp; Validasi Dataset</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <label className="block font-mono-tech text-xs font-bold uppercase mb-1">
                        NAMA DATASET:
                      </label>
                      <input
                        type="text"
                        value={gridName}
                        onChange={(e) => setGridName(e.target.value)}
                        className="w-60 px-3 py-1.5 border border-black font-mono-tech text-xs focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setGridHeaders((h) => [...h, `Kolom_${h.length + 1}`]);
                          setGridRows((rs) => rs.map((r) => [...r, ""]));
                        }}
                        className="px-3 py-1.5 border border-black bg-white hover:bg-[#EBEB00] font-mono-tech text-[11px] font-bold cursor-pointer"
                      >
                        + Kolom
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setGridRows((rs) => [...rs, new Array(gridHeaders.length).fill("")])
                        }
                        className="px-3 py-1.5 border border-black bg-white hover:bg-[#EBEB00] font-mono-tech text-[11px] font-bold cursor-pointer"
                      >
                        + Baris
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto border border-black">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-black text-white font-mono-tech">
                          {gridHeaders.map((hdr, cIdx) => (
                            <th key={cIdx} className="p-1.5 border-r border-white/20 min-w-[120px]">
                              <input
                                type="text"
                                value={hdr}
                                onChange={(e) => {
                                  const next = [...gridHeaders];
                                  next[cIdx] = e.target.value;
                                  setGridHeaders(next);
                                }}
                                className="w-full bg-white/10 text-white px-2 py-1 text-xs font-bold focus:outline-none focus:bg-white focus:text-black"
                              />
                            </th>
                          ))}
                          <th className="w-12 px-2">AKSI</th>
                        </tr>
                      </thead>
                      <tbody>
                        {gridRows.map((row, rIdx) => (
                          <tr key={rIdx} className="border-t border-black/20">
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="p-1 border-r border-black/20">
                                <input
                                  type="text"
                                  value={cell}
                                  onChange={(e) => {
                                    const next = gridRows.map((r) => [...r]);
                                    next[rIdx][cIdx] = e.target.value;
                                    setGridRows(next);
                                  }}
                                  className="w-full px-2 py-1 text-xs font-sans focus:bg-[#EBEB00]/20 focus:outline-none"
                                />
                              </td>
                            ))}
                            <td className="p-1 text-center font-mono-tech">
                              {gridRows.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setGridRows((rs) => rs.filter((_, idx) => idx !== rIdx))
                                  }
                                  className="text-black/40 hover:text-[#FF2E2E] cursor-pointer font-bold"
                                >
                                  ×
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleGridSubmit}
                      className="px-6 py-2.5 bg-black text-white font-mono-tech text-xs font-bold hover:bg-[#003BFF] transition-colors flex items-center gap-2 shadow-[3px_3px_0px_#000000] cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#EBEB00]" />
                      <span>Muat &amp; Validasi Tabel</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          AREA KONTEN MODE 2: DATA CONTOH SIMULASI PIVOT (SERAGAM DATASTEP.TSX)
         ========================================================================= */}
      {showInputArea && sourceMode === "contoh" && (
        <div className="border border-black bg-white p-6 shadow-[6px_6px_0px_#000000] space-y-5">
          <div className="border-b border-black pb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-mono-tech text-sm font-bold text-black uppercase">
                SIMULASI DATASET CONTOH UNTUK PIVOTTABLE
              </h3>
              <p className="font-sans text-xs text-black/60">
                Dataset contoh berisi kolom Bulan, Produk, Area, dan Penjualan (12 baris) siap digunakan untuk mencoba fitur PivotTable &amp; Insert Chart.
              </p>
            </div>
            <span className="px-2.5 py-1 border border-black bg-[#EBEB00] font-mono-tech text-[10px] font-bold">
              12 BARIS × 4 KOLOM
            </span>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                onLoadSample();
                setShowInputArea(false);
              }}
              className="px-6 py-2.5 bg-black text-white font-mono-tech text-xs font-bold hover:bg-[#003BFF] transition-colors flex items-center gap-2 shadow-[3px_3px_0px_#000000] cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-[#EBEB00]" />
              <span>Muat Data Contoh Sekarang</span>
            </button>
          </div>
        </div>
      )}

      {/* =========================================================================
          RINGKASAN DATASET & PRATINJAU 8 BARIS (SERAGAM DENGAN ANALISIS BARU)
         ========================================================================= */}
      {dataset && (
        <div className="border border-black bg-white shadow-[6px_6px_0px_#000000] overflow-hidden">
          <div className="bg-[#EFEFEF] border-b border-black p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-[#00D084] border border-black inline-block" />
              <span className="font-mono-tech text-xs font-bold text-black uppercase tracking-wider">
                RINGKASAN STRUKTUR DATASET: {dataset.name}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 font-mono-tech text-xs">
              {dataset.sourceType === "image" ? (
                <span className="px-2 py-0.5 border border-black bg-[#EBEB00] text-black font-bold flex items-center gap-1.5 shadow-[2px_2px_0px_#000000]">
                  <Sparkles className="w-3.5 h-3.5 text-[#003BFF]" />
                  <span>FORMAT: GAMBAR (AI VISION)</span>
                </span>
              ) : (
                <span className="px-2 py-0.5 border border-black bg-white font-bold">
                  FORMAT: {dataset.sourceType.toUpperCase()}
                </span>
              )}
              <span className="px-2 py-0.5 border border-black bg-white font-bold text-[#003BFF]">
                SUMBER: MENTAH
              </span>
              <button
                type="button"
                onClick={() => setShowInputArea((v) => !v)}
                className="px-2.5 py-0.5 border border-black bg-white hover:bg-[#EBEB00] font-bold flex items-center gap-1 cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3 h-3" />
                <span>GANTI</span>
              </button>
              <button
                type="button"
                onClick={onClearDataset}
                className="px-2 py-0.5 border border-black bg-white hover:bg-[#FF2E2E] hover:text-white font-bold flex items-center cursor-pointer transition-colors"
                title="Hapus dataset ini"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-black border-b border-black bg-white font-mono-tech text-center">
            <div className="p-4">
              <div className="text-[10px] text-black/50 font-bold uppercase">TOTAL BARIS</div>
              <div className="text-2xl font-bold text-black mt-1">{dataset.rowCount}</div>
            </div>
            <div className="p-4">
              <div className="text-[10px] text-black/50 font-bold uppercase">TOTAL KOLOM</div>
              <div className="text-2xl font-bold text-black mt-1">{dataset.colCount}</div>
            </div>
            <div className="p-4">
              <div className="text-[10px] text-black/50 font-bold uppercase">SEL KOSONG (MISSING)</div>
              <div
                className={`text-2xl font-bold mt-1 ${
                  emptyCellsCount > 0 ? "text-[#FF2E2E]" : "text-[#00D084]"
                }`}
              >
                {emptyCellsCount}
              </div>
            </div>
          </div>

          {dataset.columnInfo && dataset.columnInfo.length > 0 && (
            <div className="p-4 bg-[#F9F9F9] border-b border-black">
              <div className="font-mono-tech text-[10px] text-black/60 uppercase font-bold mb-2">
                ANALISIS TIPE KOLOM &amp; KEBERSIHAN DATA:
              </div>
              <div className="flex flex-wrap gap-2">
                {dataset.columnInfo.map((col) => (
                  <div
                    key={col.name}
                    className="border border-black bg-white px-2.5 py-1.5 font-mono-tech text-xs flex items-center gap-2"
                  >
                    <span className="font-bold text-black">{col.name}</span>
                    <span
                      className={`text-[10px] uppercase font-bold px-1.5 py-0.2 border ${
                        col.type === "numeric"
                          ? "bg-[#003BFF] text-white border-black"
                          : "bg-[#EBEB00] text-black border-black"
                      }`}
                    >
                      {col.type}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {dataset.rows.length > 0 && (
            <div className="p-4 overflow-x-auto">
              <div className="font-mono-tech text-[10px] text-black/60 uppercase font-bold mb-2">
                PRATINJAU 8 BARIS PERTAMA:
              </div>
              <table className="w-full text-left font-mono-tech text-xs border border-black">
                <thead className="bg-[#EFEFEF] border-b border-black">
                  <tr>
                    <th className="p-2 border-r border-black w-10 text-center text-black/50 font-bold">
                      #
                    </th>
                    {dataset.columns.map((col) => (
                      <th key={col} className="p-2 border-r border-black font-bold uppercase">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10">
                  {dataset.rows.slice(0, 8).map((row, idx) => (
                    <tr key={idx} className="hover:bg-[#F9F9F9]">
                      <td className="p-2 border-r border-black text-center text-black/50 font-bold">
                        {idx + 1}
                      </td>
                      {dataset.columns.map((col) => (
                        <td key={col} className="p-2 border-r border-black text-black">
                          {row[col] !== undefined && row[col] !== "" ? (
                            String(row[col])
                          ) : (
                            <span className="text-black/30 italic">(kosong)</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="p-4 bg-[#F8F8F8] border-t border-black flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono-tech text-xs text-black/60">
              Data siap disusun menjadi PivotTable &amp; PivotChart.
            </span>
            <button
              type="button"
              onClick={onProceedToPivot}
              className="px-6 py-2.5 bg-black text-white font-mono-tech text-xs font-bold hover:bg-[#003BFF] transition-colors flex items-center gap-2 shadow-[3px_3px_0px_#000000] cursor-pointer"
            >
              <span>Lanjut ke Langkah 2: PivotTable &amp; Chart</span>
              <ArrowRight className="w-4 h-4 text-[#EBEB00]" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
