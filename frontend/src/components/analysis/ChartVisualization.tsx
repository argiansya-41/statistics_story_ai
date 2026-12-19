"use client";

import React, { useState } from "react";
import type { VisualizationSpec } from "@/lib/types/analysis";
import { BarChart3, TrendingUp, Info, Lightbulb, Sparkles, CheckCircle2 } from "lucide-react";

interface ChartVisualizationProps {
  visualisasi?: VisualizationSpec[];
}

export const ChartVisualization: React.FC<ChartVisualizationProps> = ({ visualisasi }) => {
  const [activeTab, setActiveTab] = useState(0);
  const [hoveredPoint, setHoveredPoint] = useState<{ x: number; y: number; label?: string } | null>(null);
  const [hoveredBar, setHoveredBar] = useState<{ label: string; value: number } | null>(null);

  if (!visualisasi || visualisasi.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
        Grafik visualisasi belum tersedia untuk analisis ini.
      </div>
    );
  }

  const spec = visualisasi[activeTab] || visualisasi[0];
  const { jenis_grafik, judul, label_x, label_y, data_grafik } = spec;

  // Modern Chart Color Palette (Standard Scientific / Analytics Palette)
  const colors = {
    primary: "#2563EB",       // Royal Blue
    primaryLight: "#3B82F6",  // Blue
    secondary: "#10B981",     // Emerald Green
    accent: "#F59E0B",        // Amber
    trendline: "#EF4444",     // Crimson Red
    meanLine: "#DC2626",      // Red Mean
    grid: "#E2E8F0",          // Subtle slate grid
    gridLight: "#F1F5F9",
    axis: "#94A3B8",          // Slate-400
    text: "#64748B",          // Slate-500
    textDark: "#1E293B",      // Slate-800
  };

  const barPalette = ["#3B82F6", "#10B981", "#F59E0B", "#8B5CF6", "#EC4899", "#06B6D4"];

  // Helper to extract numeric min and max from bin object or its label string
  const getBinBounds = (b: { label: string; min?: number; max?: number }) => {
    if (typeof b.min === "number" && typeof b.max === "number" && !isNaN(b.min) && !isNaN(b.max)) {
      return { min: b.min, max: b.max };
    }
    if (b.label) {
      const cleaned = b.label.replace(/\s+/g, "");
      const parts = cleaned.split(/[–\-—]/).map(Number);
      if (parts.length >= 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        return { min: parts[0], max: parts[1] };
      }
    }
    return null;
  };

  // Helper to format bin labels concisely without unnecessary trailing zeroes (e.g. 0–10 instead of 0.00–10.00)
  const formatBinLabel = (b: { label: string; min?: number; max?: number }) => {
    const bounds = getBinBounds(b);
    if (bounds) {
      const fmt = (n: number) => (Number.isInteger(n) ? n.toString() : n.toFixed(1));
      return `${fmt(bounds.min)}–${fmt(bounds.max)}`;
    }
    return b.label;
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              {jenis_grafik === "scatter" ? (
                <TrendingUp className="h-4 w-4" />
              ) : (
                <BarChart3 className="h-4 w-4" />
              )}
            </span>
            <h3 className="text-base font-semibold text-slate-800">
              {judul || (jenis_grafik === "scatter" ? "Diagram Tebar (Scatter Plot)" : jenis_grafik === "batang" ? "Grafik Batang" : "Histogram Distribusi")}
            </h3>
          </div>
          <p className="text-xs text-slate-500 pl-9">
            {jenis_grafik === "scatter"
              ? `Hubungan antara ${label_x || "Variabel X"} dan ${label_y || "Variabel Y"}`
              : jenis_grafik === "batang"
              ? `Perbandingan nilai rata-rata antar kelompok`
              : `Frekuensi sebaran data observasi`}
          </p>
        </div>

        {/* Tab Pemilih jika terdapat lebih dari 1 grafik */}
        {visualisasi.length > 1 && (
          <div className="flex rounded-lg bg-slate-100 p-1">
            {visualisasi.map((v, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setActiveTab(i)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                  activeTab === i
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Grafik {i + 1}: {v.jenis_grafik.charAt(0).toUpperCase() + v.jenis_grafik.slice(1)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Canvas Area */}
      <div className="pt-6">
        {/* =========================================================================
            1. GRAFIK BATANG STANDARD (BAR CHART)
           ========================================================================= */}
        {jenis_grafik === "batang" && (
          <div className="w-full max-w-3xl mx-auto space-y-4">
            {(() => {
              const kategori = data_grafik.kategori || [];
              const nilai = data_grafik.nilai || [];
              const labels = data_grafik.labels || [];
              const rawMax = Math.max(...nilai, 1);
              const maxVal = Math.ceil(rawMax * 1.15);

              const shouldAngle = kategori.length > 3 || kategori.some((k) => k.length > 7);

              const width = 640;
              const height = shouldAngle ? 360 : 340;
              const marginLeft = 65;
              const marginRight = 30;
              const marginTop = 30;
              const marginBottom = shouldAngle ? 75 : 55;
              const plotWidth = width - marginLeft - marginRight;
              const plotHeight = height - marginTop - marginBottom;

              const yTicks = [0, Math.round(maxVal * 0.25), Math.round(maxVal * 0.5), Math.round(maxVal * 0.75), maxVal];
              const slotWidth = plotWidth / Math.max(kategori.length, 1);
              const barWidth = Math.min(64, slotWidth * 0.55);

              return (
                <div className="space-y-3">
                  <div className="relative aspect-[16/9] w-full">
                    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full select-none">
                      {/* Horizontal Gridlines & Y-Axis Labels */}
                      {yTicks.map((tick, i) => {
                        const yPos = marginTop + plotHeight - (tick / maxVal) * plotHeight;
                        return (
                          <g key={i}>
                            <line
                              x1={marginLeft}
                              y1={yPos}
                              x2={marginLeft + plotWidth}
                              y2={yPos}
                              stroke={colors.grid}
                              strokeWidth="1"
                              strokeDasharray="4 4"
                            />
                            <text
                              x={marginLeft - 12}
                              y={yPos + 4}
                              textAnchor="end"
                              fontSize="11"
                              fontWeight="500"
                              fill={colors.text}
                            >
                              {tick}
                            </text>
                          </g>
                        );
                      })}

                      {/* Main Axis Lines */}
                      <line
                        x1={marginLeft}
                        y1={marginTop}
                        x2={marginLeft}
                        y2={marginTop + plotHeight}
                        stroke={colors.axis}
                        strokeWidth="1.5"
                      />
                      <line
                        x1={marginLeft}
                        y1={marginTop + plotHeight}
                        x2={marginLeft + plotWidth}
                        y2={marginTop + plotHeight}
                        stroke={colors.axis}
                        strokeWidth="1.5"
                      />

                      {/* Bars */}
                      {kategori.map((kat, idx) => {
                        const val = nilai[idx] || 0;
                        const barHeight = Math.max(4, (val / maxVal) * plotHeight);
                        const x = marginLeft + idx * slotWidth + (slotWidth - barWidth) / 2;
                        const y = marginTop + plotHeight - barHeight;
                        const color = barPalette[idx % barPalette.length];
                        const isHovered = hoveredBar?.label === kat;

                        return (
                          <g
                            key={kat}
                            className="cursor-pointer transition-opacity"
                            onMouseEnter={() => setHoveredBar({ label: kat, value: val })}
                            onMouseLeave={() => setHoveredBar(null)}
                          >
                            {/* Bar with smooth rounded top corners */}
                            <rect
                              x={x}
                              y={y}
                              width={barWidth}
                              height={barHeight}
                              rx="6"
                              ry="6"
                              fill={color}
                              fillOpacity={isHovered ? 1 : 0.88}
                              stroke={color}
                              strokeWidth="1"
                            />

                            {/* Value label on top of bar */}
                            <text
                              x={x + barWidth / 2}
                              y={y - 8}
                              textAnchor="middle"
                              fontSize="12"
                              fontWeight="700"
                              fill={colors.textDark}
                            >
                              {val}
                            </text>

                            {/* Category label below X axis (Angled if multiple or long) */}
                            {shouldAngle ? (
                              <g transform={`translate(${x + barWidth / 2}, ${marginTop + plotHeight + 14})`}>
                                <text
                                  transform="rotate(-25)"
                                  textAnchor="end"
                                  fontSize="11"
                                  fontWeight="600"
                                  fill={colors.textDark}
                                >
                                  {kat}
                                </text>
                              </g>
                            ) : (
                              <text
                                x={x + barWidth / 2}
                                y={marginTop + plotHeight + 22}
                                textAnchor="middle"
                                fontSize="12"
                                fontWeight="600"
                                fill={colors.textDark}
                              >
                                {kat}
                              </text>
                            )}

                            {labels[idx] && (
                              <text
                                x={x + barWidth / 2}
                                y={marginTop + plotHeight + (shouldAngle ? 52 : 38)}
                                textAnchor="middle"
                                fontSize="10"
                                fill={colors.text}
                              >
                                {labels[idx]}
                              </text>
                            )}
                          </g>
                        );
                      })}

                      {/* Y-Axis Label */}
                      <text
                        transform={`rotate(-90)`}
                        x={-(marginTop + plotHeight / 2)}
                        y="18"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="600"
                        fill={colors.text}
                      >
                        {label_y || "Rata-rata Nilai"}
                      </text>
                    </svg>
                  </div>

                  {/* Legend / Info Bar */}
                  <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                    <span className="font-medium">Sumbu X: {label_x || "Kelompok Observasi"}</span>
                    <span className="font-medium">Sumbu Y: {label_y || "Nilai Rata-rata"}</span>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* =========================================================================
            2. HISTOGRAM STANDARD (DISTRIBUSI FREKUENSI)
           ========================================================================= */}
        {jenis_grafik === "histogram" && (
          <div className="w-full max-w-3xl mx-auto space-y-4">
            {(() => {
              const bins = data_grafik.bins || [];
              const rawMax = Math.max(...bins.map((b) => b.count), 1);
              const maxCount = Math.ceil(rawMax * 1.15);
              const mean = data_grafik.mean_marker;

              const width = 640;
              const height = 360;
              const marginLeft = 65;
              const marginRight = 30;
              const marginTop = 36;
              const marginBottom = 70;
              const plotWidth = width - marginLeft - marginRight;
              const plotHeight = height - marginTop - marginBottom;

              const yTicks = [0, Math.round(maxCount * 0.25), Math.round(maxCount * 0.5), Math.round(maxCount * 0.75), maxCount];
              const binWidth = plotWidth / Math.max(bins.length, 1);

              return (
                <div className="space-y-3">
                  <div className="relative aspect-[16/9] w-full">
                    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full select-none">
                      {/* Horizontal Gridlines */}
                      {yTicks.map((tick, i) => {
                        const yPos = marginTop + plotHeight - (tick / maxCount) * plotHeight;
                        return (
                          <g key={i}>
                            <line
                              x1={marginLeft}
                              y1={yPos}
                              x2={marginLeft + plotWidth}
                              y2={yPos}
                              stroke={colors.grid}
                              strokeWidth="1"
                              strokeDasharray="4 4"
                            />
                            <text
                              x={marginLeft - 12}
                              y={yPos + 4}
                              textAnchor="end"
                              fontSize="11"
                              fontWeight="500"
                              fill={colors.text}
                            >
                              {tick}
                            </text>
                          </g>
                        );
                      })}

                      {/* Axis Lines */}
                      <line
                        x1={marginLeft}
                        y1={marginTop}
                        x2={marginLeft}
                        y2={marginTop + plotHeight}
                        stroke={colors.axis}
                        strokeWidth="1.5"
                      />
                      <line
                        x1={marginLeft}
                        y1={marginTop + plotHeight}
                        x2={marginLeft + plotWidth}
                        y2={marginTop + plotHeight}
                        stroke={colors.axis}
                        strokeWidth="1.5"
                      />

                      {/* Histogram Bins */}
                      {bins.map((b, idx) => {
                        const barHeight = (b.count / maxCount) * plotHeight;
                        const x = marginLeft + idx * binWidth + 1.5;
                        const y = marginTop + plotHeight - barHeight;
                        const w = Math.max(3, binWidth - 3);
                        const labelText = formatBinLabel(b);

                        return (
                          <g key={idx}>
                            <rect
                              x={x}
                              y={y}
                              width={w}
                              height={barHeight}
                              rx="3"
                              ry="3"
                              fill={colors.primaryLight}
                              fillOpacity="0.85"
                              stroke={colors.primary}
                              strokeWidth="1"
                            />
                            {b.count > 0 && (
                              <text
                                x={x + w / 2}
                                y={y - 6}
                                textAnchor="middle"
                                fontSize="11"
                                fontWeight="700"
                                fill={colors.textDark}
                              >
                                {b.count}
                              </text>
                            )}

                            {/* Bin Range Label: Angled at -30 deg so adjacent labels never collide */}
                            <g transform={`translate(${x + w / 2}, ${marginTop + plotHeight + 14})`}>
                              <text
                                transform="rotate(-30)"
                                textAnchor="end"
                                fontSize="10"
                                fontWeight="500"
                                fill={colors.text}
                              >
                                {labelText}
                              </text>
                            </g>
                          </g>
                        );
                      })}

                      {/* Mean Marker Line (Garis Rata-rata) - Accurately positioned */}
                      {mean !== undefined && bins.length > 0 && (() => {
                        const firstBounds = getBinBounds(bins[0]);
                        const lastBounds = getBinBounds(bins[bins.length - 1]);

                        const minVal = firstBounds ? firstBounds.min : 0;
                        const maxVal = lastBounds ? lastBounds.max : bins.length * 10;
                        const range = maxVal - minVal || 1;

                        const rawMeanX = marginLeft + ((mean - minVal) / range) * plotWidth;
                        const meanX = isNaN(rawMeanX)
                          ? marginLeft + plotWidth / 2
                          : Math.max(marginLeft + 10, Math.min(marginLeft + plotWidth - 10, rawMeanX));

                        const formattedMean = Number.isInteger(mean) ? mean.toString() : mean.toFixed(2);
                        const badgeWidth = 84;
                        const badgeX = Math.max(marginLeft + badgeWidth / 2, Math.min(marginLeft + plotWidth - badgeWidth / 2, meanX));

                        return (
                          <g>
                            <line
                              x1={meanX}
                              y1={marginTop}
                              x2={meanX}
                              y2={marginTop + plotHeight}
                              stroke={colors.meanLine}
                              strokeWidth="2"
                              strokeDasharray="4 3"
                            />
                            <rect
                              x={badgeX - badgeWidth / 2}
                              y={marginTop - 26}
                              width={badgeWidth}
                              height="20"
                              rx="5"
                              fill="#FEF2F2"
                              stroke={colors.meanLine}
                              strokeWidth="1.2"
                            />
                            <text
                              x={badgeX}
                              y={marginTop - 12}
                              textAnchor="middle"
                              fontSize="10"
                              fontWeight="700"
                              fill={colors.meanLine}
                            >
                              Mean: {formattedMean}
                            </text>
                          </g>
                        );
                      })()}

                      {/* Y-Axis Title */}
                      <text
                        transform={`rotate(-90)`}
                        x={-(marginTop + plotHeight / 2)}
                        y="18"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="600"
                        fill={colors.text}
                      >
                        {label_y || "Frekuensi (Jumlah)"}
                      </text>
                    </svg>
                  </div>

                  <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                    <span className="font-medium">Sumbu X: {label_x || "Interval Nilai"}</span>
                    <span className="font-medium">Sumbu Y: {label_y || "Frekuensi"}</span>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* =========================================================================
            3. SCATTER PLOT STANDARD (DIAGRAM TEBAR BULAT & GARIS TREN)
           ========================================================================= */}
        {jenis_grafik === "scatter" && (
          <div className="w-full max-w-3xl mx-auto space-y-4">
            {(() => {
              const points = data_grafik.points || [];
              if (points.length === 0) {
                return <div className="text-sm text-slate-500 py-8 text-center">Titik data belum tersedia.</div>;
              }

              const xs = points.map((p) => p.x);
              const ys = points.map((p) => p.y);
              const minX = Math.min(...xs);
              const maxX = Math.max(...xs);
              const minY = Math.min(...ys);
              const maxY = Math.max(...ys);

              const width = 640;
              const height = 360;
              const marginLeft = 65;
              const marginRight = 30;
              const marginTop = 30;
              const marginBottom = 60;
              const plotWidth = width - marginLeft - marginRight;
              const plotHeight = height - marginTop - marginBottom;

              const spanX = maxX - minX || 1;
              const spanY = maxY - minY || 1;
              const padX = spanX * 0.05;
              const padY = spanY * 0.05;

              const domainMinX = Math.floor(minX - padX);
              const domainMaxX = Math.ceil(maxX + padX);
              const domainMinY = Math.floor(minY - padY);
              const domainMaxY = Math.ceil(maxY + padY);

              const rangeX = domainMaxX - domainMinX || 1;
              const rangeY = domainMaxY - domainMinY || 1;

              const mapX = (xVal: number) => marginLeft + ((xVal - domainMinX) / rangeX) * plotWidth;
              const mapY = (yVal: number) => marginTop + plotHeight - ((yVal - domainMinY) / rangeY) * plotHeight;

              // Generate clean, deduplicated tick marks
              const generateTicks = (min: number, max: number, count = 5) => {
                const step = (max - min) / count || 1;
                const ticks: number[] = [];
                for (let i = 0; i <= count; i++) {
                  const val = min + i * step;
                  ticks.push(Math.abs(val) >= 10 ? Math.round(val) : Number(val.toFixed(1)));
                }
                return Array.from(new Set(ticks));
              };

              const xTicks = generateTicks(domainMinX, domainMaxX, 5);
              const yTicks = generateTicks(domainMinY, domainMaxY, 5);

              let line = data_grafik.line;
              // Jika backend belum menyediakan garis tren (misal pada analisis korelasi yang sudah dibuat),
              // hitung garis tren linier otomatis di sisi client agar garis merah selalu muncul dengan presisi!
              if (!line && points.length >= 2) {
                const n = points.length;
                let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
                for (const p of points) {
                  sumX += p.x;
                  sumY += p.y;
                  sumXY += p.x * p.y;
                  sumXX += p.x * p.x;
                }
                const denom = n * sumXX - sumX * sumX;
                if (denom !== 0) {
                  const slope = (n * sumXY - sumX * sumY) / denom;
                  const intercept = (sumY - slope * sumX) / n;
                  line = {
                    x1: minX,
                    y1: intercept + slope * minX,
                    x2: maxX,
                    y2: intercept + slope * maxX,
                  };
                }
              }
              const lineStart = line ? { x: mapX(line.x1), y: mapY(line.y1) } : null;
              const lineEnd = line ? { x: mapX(line.x2), y: mapY(line.y2) } : null;

              const dotRadius = points.length > 250 ? 3.5 : points.length > 100 ? 4.5 : 5.5;

              return (
                <div className="space-y-4">
                  {/* Clean Legend Header */}
                  <div className="flex flex-wrap items-center justify-end gap-5 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full bg-blue-500 border border-white shadow-sm inline-block" />
                      <span className="font-medium text-slate-700">Titik Observasi ({points.length} data)</span>
                    </div>
                    {line && (
                      <div className="flex items-center gap-2">
                        <span className="h-0.5 w-5 bg-red-500 inline-block" />
                        <span className="font-medium text-slate-700">Garis Tren Linear</span>
                      </div>
                    )}
                  </div>

                  {/* SVG Chart */}
                  <div className="relative aspect-[16/9] w-full bg-white rounded-xl">
                    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full select-none">
                      {/* Horizontal Gridlines & Y-Axis Numeric Ticks */}
                      {yTicks.map((tick, i) => {
                        const yPos = mapY(tick);
                        return (
                          <g key={`y-${i}`}>
                            <line
                              x1={marginLeft}
                              y1={yPos}
                              x2={marginLeft + plotWidth}
                              y2={yPos}
                              stroke={colors.grid}
                              strokeWidth="1"
                              strokeDasharray="4 4"
                            />
                            <text
                              x={marginLeft - 12}
                              y={yPos + 4}
                              textAnchor="end"
                              fontSize="11"
                              fontWeight="500"
                              fill={colors.text}
                            >
                              {tick}
                            </text>
                          </g>
                        );
                      })}

                      {/* Vertical Gridlines & X-Axis Numeric Ticks */}
                      {xTicks.map((tick, i) => {
                        const xPos = mapX(tick);
                        return (
                          <g key={`x-${i}`}>
                            <line
                              x1={xPos}
                              y1={marginTop}
                              x2={xPos}
                              y2={marginTop + plotHeight}
                              stroke={colors.gridLight}
                              strokeWidth="1"
                              strokeDasharray="4 4"
                            />
                            <text
                              x={xPos}
                              y={marginTop + plotHeight + 20}
                              textAnchor="middle"
                              fontSize="11"
                              fontWeight="500"
                              fill={colors.text}
                            >
                              {tick}
                            </text>
                          </g>
                        );
                      })}

                      {/* Standard Coordinate Axes */}
                      <line
                        x1={marginLeft}
                        y1={marginTop}
                        x2={marginLeft}
                        y2={marginTop + plotHeight}
                        stroke={colors.axis}
                        strokeWidth="1.5"
                      />
                      <line
                        x1={marginLeft}
                        y1={marginTop + plotHeight}
                        x2={marginLeft + plotWidth}
                        y2={marginTop + plotHeight}
                        stroke={colors.axis}
                        strokeWidth="1.5"
                      />

                      {/* Regression / Trend Line */}
                      {lineStart && lineEnd && (
                        <line
                          x1={lineStart.x}
                          y1={lineStart.y}
                          x2={lineEnd.x}
                          y2={lineEnd.y}
                          stroke={colors.trendline}
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                      )}

                      {/* Data Points (CIRCLES with professional opacity for density) */}
                      {points.map((pt, idx) => {
                        const cx = mapX(pt.x);
                        const cy = mapY(pt.y);
                        const isHovered = hoveredPoint?.x === pt.x && hoveredPoint?.y === pt.y;

                        return (
                          <circle
                            key={idx}
                            cx={cx}
                            cy={cy}
                            r={isHovered ? dotRadius + 2.5 : dotRadius}
                            fill={isHovered ? "#1D4ED8" : colors.primary}
                            fillOpacity={isHovered ? 1 : 0.65}
                            stroke="#FFFFFF"
                            strokeWidth={isHovered ? 2 : 1}
                            className="cursor-pointer transition-all duration-150"
                            onMouseEnter={() => setHoveredPoint(pt)}
                            onMouseLeave={() => setHoveredPoint(null)}
                          >
                            <title>
                              {pt.label ? `${pt.label}: ` : ""}({pt.x}, {pt.y})
                            </title>
                          </circle>
                        );
                      })}

                      {/* X-Axis Title */}
                      <text
                        x={marginLeft + plotWidth / 2}
                        y={height - 12}
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="600"
                        fill={colors.textDark}
                      >
                        {label_x || "Variabel X"}
                      </text>

                      {/* Y-Axis Title */}
                      <text
                        transform={`rotate(-90)`}
                        x={-(marginTop + plotHeight / 2)}
                        y="18"
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="600"
                        fill={colors.textDark}
                      >
                        {label_y || "Variabel Y"}
                      </text>
                    </svg>
                  </div>

                  {/* Active Tooltip / Hover Banner */}
                  <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5 text-xs text-slate-600 border border-slate-200/60">
                    <div className="flex items-center gap-2">
                      <Info className="h-4 w-4 text-blue-500" />
                      {hoveredPoint ? (
                        <span>
                          Observasi Dipilih: <strong className="text-slate-850">{label_x || "X"}: {hoveredPoint.x}</strong> | <strong className="text-slate-850">{label_y || "Y"}: {hoveredPoint.y}</strong>
                          {hoveredPoint.label ? ` (${hoveredPoint.label})` : ""}
                        </span>
                      ) : (
                        <span>Arahkan kursor ke titik data untuk melihat nilai koordinat secara presisi.</span>
                      )}
                    </div>
                    <div className="text-slate-400 font-mono text-[11px]">
                      Rentang: [{minX} s.d. {maxX}] × [{minY} s.d. {maxY}]
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* =========================================================================
          PANDUAN PRAKTIS CARA MEMBACA GRAFIK VISUALISASI
         ========================================================================= */}
      <ChartExplanationGuide spec={spec} />
    </div>
  );
};

/**
 * Komponen panduan cara membaca grafik visualisasi
 * dengan bahasa yang sangat mudah dipahami mahasiswa / pemula
 */
interface ChartExplanationGuideProps {
  spec: VisualizationSpec;
}

const ChartExplanationGuide: React.FC<ChartExplanationGuideProps> = ({ spec }) => {
  const { jenis_grafik, label_x, label_y } = spec;

  return (
    <div className="mt-8 pt-6 border-t border-slate-200 space-y-4">
      {/* Header Panduan */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EBEB00] border border-black text-black">
            <Lightbulb className="h-4 w-4" />
          </div>
          <span className="font-mono-tech text-xs sm:text-sm font-bold text-black uppercase tracking-wide">
            CARA MEMBACA GRAFIK INI (PENJELASAN SEDERHANA)
          </span>
        </div>
        <span className="px-2.5 py-1 bg-slate-100 rounded-md text-[11px] font-mono-tech font-semibold text-slate-600">
          PANDUAN VISUAL RAMAH PEMULA
        </span>
      </div>

      {/* PANDUAN 1: SCATTER PLOT (KORELASI & REGRESI) */}
      {jenis_grafik === "scatter" && (
        <div className="space-y-3">
          <p className="font-sans text-xs sm:text-sm text-slate-700 leading-relaxed">
            Grafik <strong>Diagram Tebar (Scatter Plot)</strong> di atas memetakan setiap observasi murid ke dalam bentuk titik-titik koordinat berdasarkan nilai <strong>{label_x || "Variabel X"}</strong> dan <strong>{label_y || "Variabel Y"}</strong>. Berikut cara memahaminya:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Poin 1: Titik Biru */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-blue-600 inline-block shrink-0 shadow-sm" />
                <span className="font-mono-tech text-xs font-bold text-slate-800 uppercase">
                  1. Titik-Titik Biru
                </span>
              </div>
              <p className="font-sans text-xs text-slate-600 leading-relaxed">
                Setiap <strong>1 bulatan biru mewakili 1 orang siswa</strong>. Semakin posisinya ke arah kanan, nilai <strong>{label_x || "X"}</strong>-nya semakin tinggi. Semakin posisinya ke arah atas, nilai <strong>{label_y || "Y"}</strong>-nya semakin tinggi.
              </p>
            </div>

            {/* Poin 2: Garis Merah */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="w-4 h-1 bg-red-500 rounded-full inline-block shrink-0" />
                <span className="font-mono-tech text-xs font-bold text-slate-800 uppercase">
                  2. Garis Merah (Garis Tren)
                </span>
              </div>
              <p className="font-sans text-xs text-slate-600 leading-relaxed">
                Garis merah adalah <strong>garis tren rata-rata</strong>. Karena garis ini <strong>miring menanjak ke kanan atas</strong>, ini menunjukkan hubungan positif (searah): murid yang nilai {label_x || "matematika"}-nya tinggi cenderung memiliki nilai {label_y || "membaca"} yang juga lebih tinggi.
              </p>
            </div>

            {/* Poin 3: Kerapatan Sebaran */}
            <div className="p-3.5 bg-blue-50/60 rounded-xl border border-blue-200/60 space-y-1.5 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="font-mono-tech text-xs font-bold text-blue-900 uppercase">
                    3. Kerapatan Sebaran
                  </span>
                </div>
                <p className="font-sans text-xs text-blue-950/80 leading-relaxed">
                  Titik-titik biru berkumpul cukup rapat dan rapi di sekitar garis merah (tidak berantakan atau menyebar acak), membuktikan secara visual bahwa hubungan kedua variabel ini tergolong <strong>sangat erat dan konsisten</strong>.
                </p>
              </div>
            </div>
          </div>

          <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl flex items-start gap-2.5 text-xs text-amber-950 font-sans leading-relaxed">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <strong>Kesimpulan Cepat:</strong> Grafik ini secara visual membuktikan bahwa kemampuan {label_x || "matematika"} dan {label_y || "membaca"} saling mendukung secara searah. Anda bisa menggunakan garis merah ini untuk memperkirakan nilai membaca siswa baru berdasarkan nilai matematikanya.
            </div>
          </div>
        </div>
      )}

      {/* PANDUAN 2: HISTOGRAM (DISTRIBUSI FREKUENSI) */}
      {jenis_grafik === "histogram" && (
        <div className="space-y-3">
          <p className="font-sans text-xs sm:text-sm text-slate-700 leading-relaxed">
            Grafik <strong>Histogram Distribusi</strong> ini memetakan bagaimana sebaran seluruh nilai <strong>{label_x || "observasi"}</strong> dari yang terendah sampai yang tertinggi:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Poin 1 */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-blue-500 inline-block shrink-0" />
                <span className="font-mono-tech text-xs font-bold text-slate-800 uppercase">
                  1. Batang & Frekuensi
                </span>
              </div>
              <p className="font-sans text-xs text-slate-600 leading-relaxed">
                Sumbu bawah (X) membagi nilai ke dalam rentang kelompok. <strong>Tinggi setiap batang menunjukkan berapa banyak siswa</strong> yang nilainya masuk ke rentang tersebut. Angka di atas batang adalah jumlah orangnya.
              </p>
            </div>

            {/* Poin 2 */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="w-4 h-1 bg-red-600 border-dashed inline-block shrink-0" />
                <span className="font-mono-tech text-xs font-bold text-slate-800 uppercase">
                  2. Garis Rata-Rata (Mean)
                </span>
              </div>
              <p className="font-sans text-xs text-slate-600 leading-relaxed">
                Garis merah putus-putus menunjukkan <strong>titik tengah rata-rata kelas</strong>. Perhatikan bahwa batang tertinggi berada tepat di sekitar garis merah ini, menandakan mayoritas siswa berada di nilai rata-rata.
              </p>
            </div>

            {/* Poin 3 */}
            <div className="p-3.5 bg-blue-50/60 rounded-xl border border-blue-200/60 space-y-1.5 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="font-mono-tech text-xs font-bold text-blue-900 uppercase">
                    3. Bentuk Lonceng Normal
                  </span>
                </div>
                <p className="font-sans text-xs text-blue-950/80 leading-relaxed">
                  Bentuk grafik yang meninggi di bagian tengah dan melandai rendah di kedua ujung kiri dan kanan menandakan bahwa data Anda <strong>terdistribusi normal (alami dan wajar)</strong>.
                </p>
              </div>
            </div>
          </div>

          <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl flex items-start gap-2.5 text-xs text-amber-950 font-sans leading-relaxed">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <strong>Kesimpulan Cepat:</strong> Mayoritas siswa memiliki nilai berkumpul di rentang sedang/rata-rata, dan hanya sebagian kecil yang memperoleh nilai ekstrem sangat rendah atau ekstrem sangat tinggi.
            </div>
          </div>
        </div>
      )}

      {/* PANDUAN 3: GRAFIK BATANG / BAR CHART (UJI T) */}
      {jenis_grafik === "batang" && (
        <div className="space-y-3">
          <p className="font-sans text-xs sm:text-sm text-slate-700 leading-relaxed">
            Grafik <strong>Batang Perbandingan</strong> ini membandingkan capaian nilai rata-rata antara kelompok yang diuji:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Poin 1 */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-blue-500 inline-block shrink-0" />
                <span className="font-mono-tech text-xs font-bold text-slate-800 uppercase">
                  1. Ketinggian Batang
                </span>
              </div>
              <p className="font-sans text-xs text-slate-600 leading-relaxed">
                Setiap batang mewakili <strong>nilai rata-rata dari satu kelompok</strong>. Semakin tinggi batang kelompok tersebut, semakin tinggi skor rata-rata yang diperoleh.
              </p>
            </div>

            {/* Poin 2 */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-emerald-500 inline-block shrink-0" />
                <span className="font-mono-tech text-xs font-bold text-slate-800 uppercase">
                  2. Selisih Antar Kelompok
                </span>
              </div>
              <p className="font-sans text-xs text-slate-600 leading-relaxed">
                Jarak perbedaan tinggi antara batang memperlihatkan secara jelas seberapa besar kesenjangan performa antara kelompok pertama dan kelompok kedua.
              </p>
            </div>

            {/* Poin 3 */}
            <div className="p-3.5 bg-blue-50/60 rounded-xl border border-blue-200/60 space-y-1.5 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="font-mono-tech text-xs font-bold text-blue-900 uppercase">
                    3. Uji Nyata Ilmiah
                  </span>
                </div>
                <p className="font-sans text-xs text-blue-950/80 leading-relaxed">
                  Perbedaan tinggi pada grafik ini dibuktikan secara ilmiah lewat nilai <strong>p-value di Tab 01</strong> untuk memastikan perbedaan tersebut bukan karena faktor kebetulan.
                </p>
              </div>
            </div>
          </div>

          <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl flex items-start gap-2.5 text-xs text-amber-950 font-sans leading-relaxed">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <strong>Kesimpulan Cepat:</strong> Anda bisa langsung mengetahui kelompok mana yang lebih unggul secara visual tanpa harus bingung membaca tabel angka mentah.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
