"use client";

import React, { useState } from "react";
import { PivotChartRenderer } from "./PivotChartRenderer";
import { PivotNarrativePanel } from "./PivotNarrativePanel";
import type {
  PivotChartConfig,
  PivotChartData,
  PivotNarrativeLang,
  PivotNarrativeState,
} from "@/lib/analytics/types";
import {
  BarChart3,
  Minimize2,
  Minus,
  Sparkles,
  Square,
  X,
} from "lucide-react";

interface WindowRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

type ResizeDir = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

interface FloatingPivotChartWindowProps {
  chart: PivotChartConfig;
  index: number;
  subtypeLabel: string;
  chartData: PivotChartData;
  zIndex: number;
  minimized: boolean;
  narrativeState: PivotNarrativeState;
  onFocus: () => void;
  onToggleMinimize: () => void;
  onClose: () => void;
  onEditType: () => void;
  onBottomChange?: (bottomPx: number) => void;
  onToggleNarrative: () => void;
  onChangeNarrativeLang: (lang: PivotNarrativeLang) => void;
  onRegenerateNarrative: (lang: PivotNarrativeLang) => void;
  onCloseNarrative: () => void;
}

function computeInitialRect(index: number): WindowRect {
  const vw = typeof window !== "undefined" ? window.innerWidth : 1366;
  const width = Math.min(640, Math.max(290, vw - 64));
  const height = 440;
  const cascade = (index % 5) * 32;

  const x = vw >= 1024 ? 12 + cascade : 8;
  const y = 36 + cascade;

  return { x, y, width, height };
}

export const FloatingPivotChartWindow: React.FC<FloatingPivotChartWindowProps> = ({
  chart,
  index,
  subtypeLabel,
  chartData,
  zIndex,
  minimized,
  narrativeState,
  onFocus,
  onToggleMinimize,
  onClose,
  onEditType,
  onBottomChange,
  onToggleNarrative,
  onChangeNarrativeLang,
  onRegenerateNarrative,
  onCloseNarrative,
}) => {
  const [rect, setRect] = useState<WindowRect>(() => computeInitialRect(index));
  const [maximized, setMaximized] = useState(false);

  if (minimized) return null;

  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    onFocus();
    if (maximized) return;

    e.preventDefault();
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const startScrollX = window.scrollX;
    const startScrollY = window.scrollY;
    const origin = { ...rect };

    const onMove = (ev: PointerEvent) => {
      const vw = window.innerWidth;
      const dx = ev.clientX - startClientX + (window.scrollX - startScrollX);
      const dy = ev.clientY - startClientY + (window.scrollY - startScrollY);

      const nextX = Math.max(-160, Math.min(Math.max(420, vw - 180), origin.x + dx));
      const nextY = Math.max(-420, origin.y + dy);
      setRect((prev) => ({ ...prev, x: nextX, y: nextY }));
      onBottomChange?.(nextY + origin.height);
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startResize = (dir: ResizeDir) => (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onFocus();
    if (maximized) return;

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const startScrollX = window.scrollX;
    const startScrollY = window.scrollY;
    const origin = { ...rect };
    const minW = Math.min(340, Math.max(260, window.innerWidth - 32));
    const maxW = Math.max(760, window.innerWidth - 48);
    const minH = 260;

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startClientX + (window.scrollX - startScrollX);
      const dy = ev.clientY - startClientY + (window.scrollY - startScrollY);

      let { x, y, width, height } = origin;

      if (dir.includes("e")) {
        width = Math.max(minW, Math.min(maxW, origin.width + dx));
      }
      if (dir.includes("s")) {
        height = Math.max(minH, origin.height + dy);
      }
      if (dir.includes("w")) {
        const clampedDx = Math.min(origin.width - minW, dx);
        x = Math.max(-160, origin.x + clampedDx);
        width = Math.min(maxW, origin.width - (x - origin.x));
      }
      if (dir.includes("n")) {
        const clampedDy = Math.min(origin.height - minH, dy);
        y = Math.max(-420, origin.y + clampedDy);
        height = origin.height - (y - origin.y);
      }

      setRect({ x, y, width, height });
      onBottomChange?.(y + height);
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const windowStyle: React.CSSProperties = maximized
    ? {
        position: "fixed",
        left: 16,
        top: 16,
        width: "calc(100vw - 32px)",
        height: "calc(100vh - 72px)",
        zIndex,
      }
    : {
        position: "absolute",
        left: rect.x,
        top: rect.y,
        width: rect.width,
        height: rect.height,
        zIndex,
      };

  return (
    <div
      onPointerDown={onFocus}
      style={windowStyle}
      className="bg-white border-2 border-black shadow-[6px_6px_0px_#000000] flex flex-col overflow-hidden"
    >
      {/* Title Bar Mengambang gaya Desktop Window (_ □ ×) */}
      <div
        onPointerDown={startDrag}
        onDoubleClick={() => setMaximized((v) => !v)}
        className={`bg-[#EFEFEF] border-b border-black px-3 py-2 flex items-center justify-between gap-2 select-none shrink-0 ${
          maximized ? "cursor-default" : "cursor-move"
        }`}
        title={maximized ? "Double-click untuk kembalikan ukuran" : "Geser untuk memindahkan posisi jendela grafik"}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-5 h-5 bg-[#003BFF] text-white border border-black flex items-center justify-center shrink-0">
            <BarChart3 className="w-3 h-3" />
          </span>
          <span className="font-mono-tech text-xs font-bold text-black truncate">
            PivotChart #{index + 1} · {subtypeLabel}
          </span>
        </div>

        {/* Kontrol Jendela Persis Desktop (_  □  ×) */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleMinimize}
            title="Minimize jendela grafik"
            aria-label="Minimize jendela grafik"
            className="w-7 h-6 border border-black/30 bg-white hover:bg-slate-200 flex items-center justify-center text-black cursor-pointer transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setMaximized((v) => !v)}
            title={maximized ? "Kembalikan ukuran jendela" : "Perbesar jendela grafik"}
            aria-label={maximized ? "Kembalikan ukuran jendela" : "Perbesar jendela grafik"}
            className="w-7 h-6 border border-black/30 bg-white hover:bg-slate-200 flex items-center justify-center text-black cursor-pointer transition-colors"
          >
            {maximized ? (
              <Minimize2 className="w-3 h-3" />
            ) : (
              <Square className="w-3 h-3" />
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            title="Tutup & hapus grafik ini"
            aria-label="Tutup grafik"
            className="w-7 h-6 border border-black/30 bg-white hover:bg-[#FF2E2E] hover:text-white hover:border-black flex items-center justify-center text-black cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Sub-toolbar Aksi Chart */}
      <div className="px-3.5 py-2 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2 shrink-0">
        <span className="text-[11px] font-sans text-slate-500 truncate">
          Terhubung live ke PivotTable · {chart.title}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={narrativeState.loading}
            onClick={onToggleNarrative}
            className="px-2.5 py-1 bg-[#EBEB00] text-black border border-black hover:bg-black hover:text-[#EBEB00] disabled:opacity-50 font-mono-tech text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
            title={`Buat narasi AI khusus untuk grafik #${index + 1} (${subtypeLabel})`}
          >
            <Sparkles className="w-3 h-3" />
            <span>
              {narrativeState.loading
                ? "Menyusun..."
                : narrativeState.open
                ? "Tutup Narasi"
                : "Narasi Grafik"}
            </span>
          </button>

          <button
            type="button"
            onClick={onEditType}
            className="px-2.5 py-1 bg-[#003BFF] text-white border border-black hover:bg-black font-mono-tech text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <BarChart3 className="w-3 h-3" />
            <span>Ganti Tipe Chart</span>
          </button>
        </div>
      </div>

      {/* Konten Grafik + Narasi Khusus Grafik (Scrollable saat dibesarkan/diperkecil) */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4 bg-white">
        <PivotChartRenderer
          data={chartData}
          category={chart.category}
          subtype={chart.subtype}
          title={chart.title}
        />

        {narrativeState.open && (
          <PivotNarrativePanel
            variant="chart"
            title={`Narasi AI Grafik #${index + 1} · ${subtypeLabel}`}
            subtitle={`Interpretasi khusus grafik "${chart.title}" berbasis angka aktif PivotTable.`}
            state={narrativeState}
            onChangeLang={onChangeNarrativeLang}
            onRegenerate={onRegenerateNarrative}
            onClose={onCloseNarrative}
          />
        )}
      </div>

      {/* Handle Resize Tepi & Sudut Jendela (Saat Tidak Maximize) */}
      {!maximized && (
        <>
          <div
            onPointerDown={startResize("n")}
            className="absolute top-0 left-2 right-2 h-1.5 cursor-ns-resize z-10"
          />
          <div
            onPointerDown={startResize("s")}
            className="absolute bottom-0 left-2 right-4 h-1.5 cursor-ns-resize z-10"
          />
          <div
            onPointerDown={startResize("w")}
            className="absolute left-0 top-2 bottom-2 w-1.5 cursor-ew-resize z-10"
          />
          <div
            onPointerDown={startResize("e")}
            className="absolute right-0 top-2 bottom-4 w-1.5 cursor-ew-resize z-10"
          />
          <div
            onPointerDown={startResize("nw")}
            className="absolute top-0 left-0 w-3 h-3 cursor-nwse-resize z-20"
          />
          <div
            onPointerDown={startResize("ne")}
            className="absolute top-0 right-0 w-3 h-3 cursor-nesw-resize z-20"
          />
          <div
            onPointerDown={startResize("sw")}
            className="absolute bottom-0 left-0 w-3 h-3 cursor-nesw-resize z-20"
          />
          <div
            onPointerDown={startResize("se")}
            title="Tarik untuk mengubah ukuran grafik"
            className="absolute bottom-0 right-0 w-4 h-4 cursor-nwse-resize z-20 flex items-end justify-end p-0.5 text-slate-400 hover:text-black"
          >
            <svg viewBox="0 0 10 10" className="w-3 h-3" aria-hidden="true">
              <path
                d="M9 1L1 9M9 5L5 9"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="square"
              />
            </svg>
          </div>
        </>
      )}
    </div>
  );
};
