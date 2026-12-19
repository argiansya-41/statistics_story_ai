"use client";

import React, { useState } from "react";
import { formatExcelNumber } from "@/lib/analytics/pivotEngine";
import type {
  PivotChartCategory,
  PivotChartData,
  PivotChartSubtype,
} from "@/lib/analytics/types";
import { Info } from "lucide-react";

const SERIES_PALETTE = [
  "#3B82F6",
  "#10B981",
  "#F59E0B",
  "#8B5CF6",
  "#EC4899",
  "#06B6D4",
  "#EF4444",
  "#14B8A6",
];

interface PivotChartRendererProps {
  data: PivotChartData;
  category: PivotChartCategory;
  subtype: PivotChartSubtype;
  title?: string;
  compact?: boolean;
}

interface TreeNodeItem {
  label: string;
  val: number;
  pct: number;
  color: string;
}

interface TreeRect {
  x: number;
  y: number;
  w: number;
  h: number;
  item: TreeNodeItem;
}

function layoutProportionalTreemap(
  items: TreeNodeItem[],
  x: number,
  y: number,
  w: number,
  h: number
): TreeRect[] {
  if (items.length === 0 || w <= 0 || h <= 0) return [];
  if (items.length === 1) {
    return [{ x, y, w, h, item: items[0] }];
  }

  const total = items.reduce((sum, it) => sum + it.val, 0);
  if (total <= 0) return [];

  let acc = 0;
  let splitIdx = 1;
  const half = total / 2;
  for (let i = 0; i < items.length - 1; i++) {
    acc += items[i].val;
    splitIdx = i + 1;
    if (acc >= half) break;
  }

  const firstGroup = items.slice(0, splitIdx);
  const secondGroup = items.slice(splitIdx);
  const firstSum = firstGroup.reduce((s, it) => s + it.val, 0);
  const ratio = firstSum / total;

  if (w >= h) {
    const w1 = w * ratio;
    return [
      ...layoutProportionalTreemap(firstGroup, x, y, w1, h),
      ...layoutProportionalTreemap(secondGroup, x + w1, y, w - w1, h),
    ];
  }
  const h1 = h * ratio;
  return [
    ...layoutProportionalTreemap(firstGroup, x, y, w, h1),
    ...layoutProportionalTreemap(secondGroup, x, y + h1, w, h - h1),
  ];
}

interface ChartTooltipRow {
  color: string;
  label: string;
  value: string;
  highlight?: boolean;
}

interface ChartTooltipData {
  title: string;
  subtitle?: string;
  value?: string;
  extra?: string;
  color?: string;
  rows?: ChartTooltipRow[];
  xFrac: number;
  yFrac: number;
}

interface AxisGuideState {
  x?: number;
  y?: number;
  xLabel?: string;
  yLabel?: string;
}

export const PivotChartRenderer: React.FC<PivotChartRendererProps> = ({
  data,
  category,
  subtype,
  title = "Total",
  compact = false,
}) => {
  const [hoverText, setHoverText] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<ChartTooltipData | null>(null);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [axisGuide, setAxisGuide] = useState<AxisGuideState | null>(null);
  const [lineHover, setLineHover] = useState<{ catIdx: number; seriesIdx: number } | null>(null);

  const clearHover = () => {
    setHoverText(null);
    setTooltip(null);
    setActiveKey(null);
    setAxisGuide(null);
    setLineHover(null);
  };

  if (data.categories.length === 0 || data.series.length === 0) {
    return (
      <div className="py-12 text-center text-xs text-slate-500 border border-dashed border-slate-200 bg-slate-50">
        Centang atau tarik minimal satu kolom ke area PivotTable Fields untuk menampilkan grafik.
      </div>
    );
  }

  // Batasi kategori visualisasi agar tetap terbaca rapi
  const maxCats = Math.min(data.categories.length, compact ? 10 : 16);
  const categories = data.categories.slice(0, maxCats);
  const series = data.series.map((s) => ({
    name: s.name,
    values: s.values.slice(0, maxCats),
  }));

  const shouldAngle = categories.length > 3 || categories.some((c) => c.length > 7);
  const clipLabel = (txt: string, maxLen = 28) =>
    txt.length > maxLen ? `${txt.slice(0, maxLen - 1)}…` : txt;
  const xLabel = clipLabel(data.xAxisLabel || "Kategori", 32);
  const yLabel = clipLabel(data.yAxisLabel || "Nilai", 28);

  // 1. COLUMN (Clustered, Stacked, 100% Stacked) & COMBO (Column + Line)
  if (category === "column" || category === "combo") {
    const isStacked = subtype === "stacked_column" || subtype === "stacked_column_100";
    const is100 = subtype === "stacked_column_100";
    const isCombo = category === "combo";

    const totalsPerCat = categories.map((_, cIdx) =>
      series.reduce((sum, s) => sum + Math.max(0, s.values[cIdx] || 0), 0)
    );

    const rawMax = is100
      ? 100
      : isStacked
      ? Math.max(...totalsPerCat, 1)
      : Math.max(...series.flatMap((s) => s.values), 1);

    const maxVal = is100 ? 100 : Math.ceil(rawMax * 1.15) || 1;
    const width = 640;
    const height = shouldAngle ? 365 : 335;
    const mL = 92;
    const mR = 24;
    const mT = 28;
    const mB = shouldAngle ? 84 : 62;
    const plotW = width - mL - mR;
    const plotH = height - mT - mB;
    const yTicks = [0, maxVal * 0.25, maxVal * 0.5, maxVal * 0.75, maxVal];
    const slotW = plotW / Math.max(categories.length, 1);

    // Standar Excel Combo: seluruh seri kecuali terakhir jadi Batang, seri terakhir jadi Garis Tren
    const barSeries =
      isCombo && series.length > 1 ? series.slice(0, series.length - 1) : series;
    const comboLineSeries =
      isCombo && series.length > 1 ? series[series.length - 1] : null;
    const lineValues = isCombo
      ? comboLineSeries
        ? comboLineSeries.values
        : series[0].values
      : null;

    return (
      <div className="space-y-3">
        {!compact && (
          <div className="text-center text-sm font-semibold text-slate-800">{title}</div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 text-[11px] text-slate-600">
          {barSeries.map((s, idx) => (
            <div key={s.name} className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 inline-block"
                style={{ backgroundColor: SERIES_PALETTE[idx % SERIES_PALETTE.length] }}
              />
              <span>{s.name}</span>
            </div>
          ))}
          {isCombo && (
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-0.5 bg-[#EF4444] inline-block" />
              <span>
                {comboLineSeries ? `${comboLineSeries.name} (Garis)` : "Garis Tren Nilai"}
              </span>
            </div>
          )}
        </div>

        <div className="relative" onMouseLeave={clearHover}>
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto select-none">
            <text
              x={16}
              y={mT + plotH / 2}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#475569"
              transform={`rotate(-90, 16, ${mT + plotH / 2})`}
            >
              {is100 ? "Persentase (%)" : yLabel}
            </text>
            <text
              x={mL + plotW / 2}
              y={height - 10}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#475569"
            >
              {xLabel}
            </text>

            {yTicks.map((t, i) => {
              const y = mT + plotH - (t / maxVal) * plotH;
              return (
                <g key={i}>
                  <line
                    x1={mL}
                    y1={y}
                    x2={mL + plotW}
                    y2={y}
                    stroke="#E2E8F0"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                  <text x={mL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#64748B">
                    {is100 ? `${Math.round(t)}%` : formatExcelNumber(t, 1)}
                  </text>
                </g>
              );
            })}

            <line x1={mL} y1={mT} x2={mL} y2={mT + plotH} stroke="#94A3B8" strokeWidth="1.5" />
            <line x1={mL} y1={mT + plotH} x2={mL + plotW} y2={mT + plotH} stroke="#94A3B8" strokeWidth="1.5" />

            {categories.map((cat, cIdx) => {
              const slotStart = mL + cIdx * slotW;
              const shortCat = cat.length > 13 ? `${cat.slice(0, 12)}…` : cat;

              if (isStacked) {
                const bw = Math.min(54, slotW * 0.58);
                const bx = slotStart + (slotW - bw) / 2;
                let accY = mT + plotH;
                const catTotal = totalsPerCat[cIdx] || 1;

                return (
                  <g key={cat}>
                    {barSeries.map((s, sIdx) => {
                      const rawV = Math.max(0, s.values[cIdx] || 0);
                      const plotV = is100 ? (rawV / catTotal) * 100 : rawV;
                      const bh = plotV > 0 ? Math.max(1, (plotV / maxVal) * plotH) : 0;
                      const by = accY - bh;
                      accY = by;
                      const color = SERIES_PALETTE[sIdx % SERIES_PALETTE.length];
                      const k = `stk_${cIdx}_${sIdx}`;
                      const isActive = activeKey === k;
                      const isDimmed = activeKey !== null && !isActive;

                      return (
                        <rect
                          key={s.name}
                          x={bx}
                          y={by}
                          width={bw}
                          height={bh}
                          fill={color}
                          fillOpacity={isActive ? 1 : isDimmed ? 0.55 : 0.88}
                          stroke={isActive ? "#0F172A" : bh > 0 ? "#FFFFFF" : "none"}
                          strokeWidth={isActive ? 1.5 : 1}
                          className="cursor-pointer transition-opacity"
                          onMouseEnter={() => {
                            const formatted = formatExcelNumber(rawV, 2);
                            const pctTxt = is100 ? ` (${plotV.toFixed(1)}%)` : "";
                            setActiveKey(k);
                            setHoverText(`${cat} · ${s.name}: ${formatted}${pctTxt}`);
                            setAxisGuide({
                              y: by,
                              yLabel: is100 ? `${plotV.toFixed(1)}%` : formatted,
                            });
                            setTooltip({
                              title: cat,
                              subtitle: s.name,
                              value: formatted,
                              extra: is100
                                ? `Porsi: ${plotV.toFixed(1)}% dari ${formatExcelNumber(catTotal, 2)}`
                                : `Total kategori: ${formatExcelNumber(catTotal, 2)}`,
                              color,
                              xFrac: (bx + bw / 2) / width,
                              yFrac: by / height,
                            });
                          }}
                          onMouseLeave={clearHover}
                        />
                      );
                    })}

                    {shouldAngle ? (
                      <g transform={`translate(${slotStart + slotW / 2}, ${mT + plotH + 12})`}>
                        <text transform="rotate(-25)" textAnchor="end" fontSize="10" fontWeight="600" fill="#1E293B">
                          {shortCat}
                        </text>
                      </g>
                    ) : (
                      <text x={slotStart + slotW / 2} y={mT + plotH + 20} textAnchor="middle" fontSize="11" fontWeight="600" fill="#1E293B">
                        {shortCat}
                      </text>
                    )}
                  </g>
                );
              }

              // Clustered Column
              const nBars = barSeries.length;
              const groupW = slotW * 0.72;
              const bw = Math.min(44, Math.max(8, groupW / Math.max(1, nBars) - 2));
              const totalBarsW = nBars * bw + Math.max(0, nBars - 1) * 2;
              const gx = slotStart + (slotW - totalBarsW) / 2;

              return (
                <g key={cat}>
                  {barSeries.map((s, sIdx) => {
                    const val = Math.max(0, s.values[cIdx] || 0);
                    const bh = val > 0 ? Math.max(2, (val / maxVal) * plotH) : 0;
                    const bx = gx + sIdx * (bw + 2);
                    const by = mT + plotH - bh;
                    const color = SERIES_PALETTE[sIdx % SERIES_PALETTE.length];
                    const k = `col_${cIdx}_${sIdx}`;
                    const isActive = activeKey === k;
                    const isDimmed = activeKey !== null && !isActive;

                    return (
                      <g
                        key={s.name}
                        className="cursor-pointer"
                        onMouseEnter={() => {
                          const formatted = formatExcelNumber(val, 2);
                          setActiveKey(k);
                          setHoverText(`${cat} · ${s.name}: ${formatted}`);
                          setAxisGuide({ y: by, yLabel: formatted });
                          setTooltip({
                            title: cat,
                            subtitle: s.name,
                            value: formatted,
                            color,
                            xFrac: (bx + bw / 2) / width,
                            yFrac: by / height,
                          });
                        }}
                        onMouseLeave={clearHover}
                      >
                        {bh > 0 && (
                          <rect
                            x={bx}
                            y={by}
                            width={bw}
                            height={bh}
                            fill={color}
                            fillOpacity={isActive ? 1 : isDimmed ? 0.52 : 0.88}
                            stroke={isActive ? "#0F172A" : color}
                            strokeWidth={isActive ? 1.5 : 1}
                            className="transition-opacity"
                          />
                        )}
                        {val > 0 && nBars <= 2 && categories.length <= 8 && (
                          <text
                            x={bx + bw / 2}
                            y={by - 5}
                            textAnchor="middle"
                            fontSize="9"
                            fontWeight="700"
                            fill="#1E293B"
                          >
                            {formatExcelNumber(val, 1)}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {shouldAngle ? (
                    <g transform={`translate(${slotStart + slotW / 2}, ${mT + plotH + 12})`}>
                      <text transform="rotate(-25)" textAnchor="end" fontSize="10" fontWeight="600" fill="#1E293B">
                        {shortCat}
                      </text>
                    </g>
                  ) : (
                    <text x={slotStart + slotW / 2} y={mT + plotH + 20} textAnchor="middle" fontSize="11" fontWeight="600" fill="#1E293B">
                      {shortCat}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Overlay Line untuk Combo */}
            {isCombo && lineValues && lineValues.length > 0 && (
              <>
                {categories.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#EF4444"
                    strokeWidth="2.5"
                    className="pointer-events-none"
                    points={categories
                      .map((_, i) => {
                        const cx = mL + i * slotW + slotW / 2;
                        const cy = mT + plotH - (Math.max(0, lineValues[i] || 0) / maxVal) * plotH;
                        return `${cx},${cy}`;
                      })
                      .join(" ")}
                  />
                )}
                {categories.map((cat, i) => {
                  const cx = mL + i * slotW + slotW / 2;
                  const val = Math.max(0, lineValues[i] || 0);
                  const cy = mT + plotH - (val / maxVal) * plotH;
                  const lineName = comboLineSeries ? comboLineSeries.name : "Tren Nilai";
                  const k = `combo_${i}`;
                  const isActive = activeKey === k;
                  return (
                    <circle
                      key={cat}
                      cx={cx}
                      cy={cy}
                      r={isActive ? 6.5 : 4.5}
                      fill="#EF4444"
                      stroke={isActive ? "#0F172A" : "#FFFFFF"}
                      strokeWidth={isActive ? 2 : 1.5}
                      className="cursor-pointer"
                      onMouseEnter={() => {
                        const formatted = formatExcelNumber(val, 2);
                        setActiveKey(k);
                        setHoverText(`${cat} · ${lineName}: ${formatted}`);
                        setAxisGuide({ y: cy, yLabel: formatted });
                        setTooltip({
                          title: cat,
                          subtitle: `${lineName} (Garis)`,
                          value: formatted,
                          color: "#EF4444",
                          xFrac: cx / width,
                          yFrac: cy / height,
                        });
                      }}
                      onMouseLeave={clearHover}
                    />
                  );
                })}
              </>
            )}

            {/* Garis bantu horizontal menuju sumbu Y */}
            {axisGuide?.y !== undefined && (
              <g className="pointer-events-none">
                <line
                  x1={mL}
                  y1={axisGuide.y}
                  x2={mL + plotW}
                  y2={axisGuide.y}
                  stroke="#0F172A"
                  strokeWidth="1"
                  strokeDasharray="4 3"
                  strokeOpacity="0.65"
                />
                {axisGuide.yLabel && (
                  <g>
                    <rect
                      x={Math.max(2, mL - 74)}
                      y={axisGuide.y - 9}
                      width={68}
                      height={18}
                      rx={3}
                      fill="#0F172A"
                    />
                    <text
                      x={Math.max(2, mL - 74) + 64}
                      y={axisGuide.y + 3.5}
                      textAnchor="end"
                      fontSize="9.5"
                      fontWeight="700"
                      fill="#FFFFFF"
                    >
                      {clipLabel(axisGuide.yLabel, 11)}
                    </text>
                  </g>
                )}
              </g>
            )}
          </svg>
          <FloatingTooltip tooltip={tooltip} />
        </div>

        {!compact && <TooltipBar text={hoverText} />}
      </div>
    );
  }

  // 2. BAR HORIZONTAL (Clustered, Stacked, 100% Stacked - SVG dengan sumbu numerik & grid)
  if (category === "bar") {
    const isStacked = subtype === "stacked_bar" || subtype === "stacked_bar_100";
    const is100 = subtype === "stacked_bar_100";
    const totalsPerCat = categories.map((_, cIdx) =>
      series.reduce((sum, s) => sum + Math.max(0, s.values[cIdx] || 0), 0)
    );
    const rawMax = is100
      ? 100
      : isStacked
      ? Math.max(...totalsPerCat, 1)
      : Math.max(...series.flatMap((s) => s.values), 1);
    const maxBar = is100 ? 100 : Math.ceil(rawMax * 1.15) || 1;
    const xTicks = [0, maxBar * 0.25, maxBar * 0.5, maxBar * 0.75, maxBar];

    const width = 640;
    const rowStep = isStacked ? 36 : Math.max(34, series.length * 14 + 14);
    const mL = 120;
    const mR = 46;
    const mT = 18;
    const mB = 52;
    const plotW = width - mL - mR;
    const plotH = Math.max(190, categories.length * rowStep);
    const height = plotH + mT + mB;
    const slotH = plotH / Math.max(categories.length, 1);

    return (
      <div className="space-y-3">
        {!compact && <div className="text-center text-sm font-semibold text-slate-800">{title}</div>}

        <div className="flex flex-wrap items-center justify-end gap-3 text-[11px] text-slate-600">
          {series.map((s, idx) => (
            <div key={s.name} className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 inline-block"
                style={{ backgroundColor: SERIES_PALETTE[idx % SERIES_PALETTE.length] }}
              />
              <span>{s.name}</span>
            </div>
          ))}
        </div>

        <div className="relative" onMouseLeave={clearHover}>
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto select-none">
            <text
              x={16}
              y={mT + plotH / 2}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#475569"
              transform={`rotate(-90, 16, ${mT + plotH / 2})`}
            >
              {xLabel}
            </text>
            <text
              x={mL + plotW / 2}
              y={height - 10}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#475569"
            >
              {is100 ? "Persentase (%)" : yLabel}
            </text>

            {xTicks.map((t, i) => {
              const x = mL + (t / maxBar) * plotW;
              return (
                <g key={i}>
                  <line
                    x1={x}
                    y1={mT}
                    x2={x}
                    y2={mT + plotH}
                    stroke="#E2E8F0"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                  <text x={x} y={mT + plotH + 15} textAnchor="middle" fontSize="10" fill="#64748B">
                    {is100 ? `${Math.round(t)}%` : formatExcelNumber(t, 1)}
                  </text>
                </g>
              );
            })}

            <line x1={mL} y1={mT} x2={mL} y2={mT + plotH} stroke="#94A3B8" strokeWidth="1.5" />
            <line x1={mL} y1={mT + plotH} x2={mL + plotW} y2={mT + plotH} stroke="#94A3B8" strokeWidth="1.5" />

            {categories.map((cat, cIdx) => {
              const slotTop = mT + cIdx * slotH;
              const shortCat = cat.length > 14 ? `${cat.slice(0, 13)}…` : cat;

              if (isStacked) {
                const bh = Math.min(26, slotH * 0.62);
                const by = slotTop + (slotH - bh) / 2;
                let accX = mL;
                const catTotal = totalsPerCat[cIdx] || 1;

                return (
                  <g key={cat}>
                    <text
                      x={mL - 8}
                      y={slotTop + slotH / 2 + 4}
                      textAnchor="end"
                      fontSize="10.5"
                      fontWeight="600"
                      fill="#1E293B"
                    >
                      {shortCat}
                    </text>
                    {series.map((s, sIdx) => {
                      const rawV = Math.max(0, s.values[cIdx] || 0);
                      const plotV = is100 ? (rawV / catTotal) * 100 : rawV;
                      const bw = plotV > 0 ? Math.max(1, (plotV / maxBar) * plotW) : 0;
                      const bx = accX;
                      accX += bw;
                      const color = SERIES_PALETTE[sIdx % SERIES_PALETTE.length];
                      const k = `bs_${cIdx}_${sIdx}`;
                      const isActive = activeKey === k;
                      const isDimmed = activeKey !== null && !isActive;

                      return (
                        <rect
                          key={s.name}
                          x={bx}
                          y={by}
                          width={bw}
                          height={bh}
                          fill={color}
                          fillOpacity={isActive ? 1 : isDimmed ? 0.52 : 0.88}
                          stroke={isActive ? "#0F172A" : bw > 0 ? "#FFFFFF" : "none"}
                          strokeWidth={isActive ? 1.5 : 1}
                          className="cursor-pointer transition-opacity"
                          onMouseEnter={() => {
                            const formatted = formatExcelNumber(rawV, 2);
                            const pctTxt = is100 ? ` (${plotV.toFixed(1)}%)` : "";
                            setActiveKey(k);
                            setHoverText(`${cat} · ${s.name}: ${formatted}${pctTxt}`);
                            setAxisGuide({
                              x: bx + bw,
                              xLabel: is100 ? `${plotV.toFixed(1)}%` : formatted,
                            });
                            setTooltip({
                              title: cat,
                              subtitle: s.name,
                              value: formatted,
                              extra: is100
                                ? `Porsi: ${plotV.toFixed(1)}% dari ${formatExcelNumber(catTotal, 2)}`
                                : `Total kategori: ${formatExcelNumber(catTotal, 2)}`,
                              color,
                              xFrac: (bx + bw) / width,
                              yFrac: (by + bh / 2) / height,
                            });
                          }}
                          onMouseLeave={clearHover}
                        />
                      );
                    })}
                  </g>
                );
              }

              const nBars = series.length;
              const groupH = slotH * 0.74;
              const bh = Math.min(22, Math.max(7, groupH / Math.max(1, nBars) - 2));
              const totalBarsH = nBars * bh + Math.max(0, nBars - 1) * 2;
              const gy = slotTop + (slotH - totalBarsH) / 2;

              return (
                <g key={cat}>
                  <text
                    x={mL - 8}
                    y={slotTop + slotH / 2 + 4}
                    textAnchor="end"
                    fontSize="10.5"
                    fontWeight="600"
                    fill="#1E293B"
                  >
                    {shortCat}
                  </text>
                  {series.map((s, sIdx) => {
                    const val = Math.max(0, s.values[cIdx] || 0);
                    const bw = val > 0 ? Math.max(2, (val / maxBar) * plotW) : 0;
                    const by = gy + sIdx * (bh + 2);
                    const color = SERIES_PALETTE[sIdx % SERIES_PALETTE.length];
                    const k = `br_${cIdx}_${sIdx}`;
                    const isActive = activeKey === k;
                    const isDimmed = activeKey !== null && !isActive;
                    return (
                      <g
                        key={s.name}
                        className="cursor-pointer"
                        onMouseEnter={() => {
                          const formatted = formatExcelNumber(val, 2);
                          setActiveKey(k);
                          setHoverText(`${cat} · ${s.name}: ${formatted}`);
                          setAxisGuide({ x: mL + bw, xLabel: formatted });
                          setTooltip({
                            title: cat,
                            subtitle: s.name,
                            value: formatted,
                            color,
                            xFrac: (mL + bw) / width,
                            yFrac: (by + bh / 2) / height,
                          });
                        }}
                        onMouseLeave={clearHover}
                      >
                        {bw > 0 && (
                          <rect
                            x={mL}
                            y={by}
                            width={bw}
                            height={bh}
                            fill={color}
                            fillOpacity={isActive ? 1 : isDimmed ? 0.52 : 0.88}
                            stroke={isActive ? "#0F172A" : "none"}
                            strokeWidth={isActive ? 1.5 : 0}
                            className="transition-opacity"
                          />
                        )}
                        {val > 0 && nBars <= 2 && categories.length <= 8 && (
                          <text
                            x={mL + bw + 5}
                            y={by + bh / 2 + 3}
                            textAnchor="start"
                            fontSize="9"
                            fontWeight="600"
                            fill="#475569"
                          >
                            {formatExcelNumber(val, 1)}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            })}

            {/* Garis bantu vertikal menuju sumbu X */}
            {axisGuide?.x !== undefined && (
              <g className="pointer-events-none">
                <line
                  x1={axisGuide.x}
                  y1={mT}
                  x2={axisGuide.x}
                  y2={mT + plotH}
                  stroke="#0F172A"
                  strokeWidth="1"
                  strokeDasharray="4 3"
                  strokeOpacity="0.65"
                />
                {axisGuide.xLabel && (
                  <g>
                    <rect
                      x={Math.max(mL - 10, Math.min(width - 68, axisGuide.x - 32))}
                      y={mT + plotH + 3}
                      width={64}
                      height={17}
                      rx={3}
                      fill="#0F172A"
                    />
                    <text
                      x={Math.max(mL - 10, Math.min(width - 68, axisGuide.x - 32)) + 32}
                      y={mT + plotH + 14.5}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="700"
                      fill="#FFFFFF"
                    >
                      {clipLabel(axisGuide.xLabel, 11)}
                    </text>
                  </g>
                )}
              </g>
            )}
          </svg>
          <FloatingTooltip tooltip={tooltip} />
        </div>

        {!compact && <TooltipBar text={hoverText} />}
      </div>
    );
  }

  // 3. LINE & AREA
  if (category === "line" || category === "area") {
    const isArea = category === "area";
    const isStacked = subtype === "stacked_line" || subtype === "stacked_area";
    const showVisibleMarkers =
      subtype === "line_markers" || categories.length === 1;

    const stackedMatrix: number[][] = [];
    series.forEach((s, sIdx) => {
      stackedMatrix[sIdx] = categories.map((_, cIdx) => {
        const val = Math.max(0, s.values[cIdx] || 0);
        return isStacked && sIdx > 0 ? stackedMatrix[sIdx - 1][cIdx] + val : val;
      });
    });

    const rawMax = Math.max(...stackedMatrix.flat(), 1);
    const maxVal = Math.ceil(rawMax * 1.15) || 1;
    const width = 640;
    const height = shouldAngle ? 365 : 335;
    const mL = 92;
    const mR = 24;
    const mT = 28;
    const mB = shouldAngle ? 84 : 62;
    const plotW = width - mL - mR;
    const plotH = height - mT - mB;
    const yTicks = [0, maxVal * 0.25, maxVal * 0.5, maxVal * 0.75, maxVal];

    const getX = (i: number) =>
      categories.length === 1 ? mL + plotW / 2 : mL + (i / (categories.length - 1)) * plotW;

    return (
      <div className="space-y-3">
        {!compact && <div className="text-center text-sm font-semibold text-slate-800">{title}</div>}

        <div className="flex flex-wrap items-center justify-end gap-3 text-[11px] text-slate-600">
          {series.map((s, idx) => (
            <div key={s.name} className="flex items-center gap-1.5">
              <span
                className="w-3 h-0.5 inline-block"
                style={{ backgroundColor: SERIES_PALETTE[idx % SERIES_PALETTE.length] }}
              />
              <span>{s.name}</span>
            </div>
          ))}
        </div>

        <div className="relative" onMouseLeave={clearHover}>
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto select-none">
            <text
              x={16}
              y={mT + plotH / 2}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#475569"
              transform={`rotate(-90, 16, ${mT + plotH / 2})`}
            >
              {yLabel}
            </text>
            <text
              x={mL + plotW / 2}
              y={height - 10}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#475569"
            >
              {xLabel}
            </text>

            {yTicks.map((t, i) => {
              const y = mT + plotH - (t / maxVal) * plotH;
              return (
                <g key={i}>
                  <line x1={mL} y1={y} x2={mL + plotW} y2={y} stroke="#E2E8F0" strokeWidth="1" strokeDasharray="4 4" />
                  <text x={mL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#64748B">
                    {formatExcelNumber(t, 1)}
                  </text>
                </g>
              );
            })}
            <line x1={mL} y1={mT} x2={mL} y2={mT + plotH} stroke="#94A3B8" strokeWidth="1.5" />
            <line x1={mL} y1={mT + plotH} x2={mL + plotW} y2={mT + plotH} stroke="#94A3B8" strokeWidth="1.5" />

            {/* Garis bantu vertikal & horizontal saat hover di area grafik */}
            {lineHover && (() => {
              const hx = getX(lineHover.catIdx);
              const activeValY =
                mT + plotH - (stackedMatrix[lineHover.seriesIdx]?.[lineHover.catIdx] || 0) / maxVal * plotH;
              const activeRaw = series[lineHover.seriesIdx]?.values[lineHover.catIdx] || 0;
              return (
                <g className="pointer-events-none">
                  <line
                    x1={hx}
                    y1={mT}
                    x2={hx}
                    y2={mT + plotH}
                    stroke="#64748B"
                    strokeWidth="1"
                    strokeDasharray="4 3"
                  />
                  <line
                    x1={mL}
                    y1={activeValY}
                    x2={hx}
                    y2={activeValY}
                    stroke="#0F172A"
                    strokeWidth="1"
                    strokeDasharray="4 3"
                    strokeOpacity="0.7"
                  />
                  <rect
                    x={Math.max(2, mL - 74)}
                    y={activeValY - 9}
                    width={68}
                    height={18}
                    rx={3}
                    fill="#0F172A"
                  />
                  <text
                    x={Math.max(2, mL - 74) + 64}
                    y={activeValY + 3.5}
                    textAnchor="end"
                    fontSize="9.5"
                    fontWeight="700"
                    fill="#FFFFFF"
                  >
                    {clipLabel(formatExcelNumber(activeRaw, 2), 11)}
                  </text>
                </g>
              );
            })()}

            {series.map((s, sIdx) => {
              const color = SERIES_PALETTE[sIdx % SERIES_PALETTE.length];
              const isFocusSeries = lineHover?.seriesIdx === sIdx;
              const isDimmed = lineHover !== null && !isFocusSeries;
              const pts = categories.map((_, cIdx) => ({
                x: getX(cIdx),
                y: mT + plotH - (stackedMatrix[sIdx][cIdx] / maxVal) * plotH,
                yBase:
                  isStacked && sIdx > 0
                    ? mT + plotH - (stackedMatrix[sIdx - 1][cIdx] / maxVal) * plotH
                    : mT + plotH,
                rawVal: s.values[cIdx] || 0,
              }));
              const lineStr = pts.map((p) => `${p.x},${p.y}`).join(" ");
              let areaPath = "";
              if (isArea && pts.length > 0) {
                const topEdge = pts.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
                const bottomEdge = [...pts]
                  .reverse()
                  .map((p) => `L ${p.x} ${p.yBase}`)
                  .join(" ");
                areaPath = `${topEdge} ${bottomEdge} Z`;
              }

              return (
                <g key={s.name} className="pointer-events-none">
                  {areaPath && (
                    <path
                      d={areaPath}
                      fill={color}
                      fillOpacity={isFocusSeries ? 0.34 : isDimmed ? 0.1 : 0.22}
                    />
                  )}
                  {pts.length > 1 && (
                    <polyline
                      fill="none"
                      stroke={color}
                      strokeWidth={isFocusSeries ? 3.2 : 2.2}
                      strokeOpacity={isDimmed ? 0.45 : 1}
                      points={lineStr}
                    />
                  )}
                  {pts.map((p, cIdx) => {
                    const isActiveCat = lineHover?.catIdx === cIdx;
                    const isActivePt = isActiveCat && isFocusSeries;
                    if (!showVisibleMarkers && !isActiveCat) return null;
                    return (
                      <circle
                        key={cIdx}
                        cx={p.x}
                        cy={p.y}
                        r={isActivePt ? 6 : isActiveCat ? 4.5 : 4}
                        fill={color}
                        stroke={isActivePt ? "#0F172A" : "#FFFFFF"}
                        strokeWidth={isActivePt ? 2 : 1.5}
                      />
                    );
                  })}
                </g>
              );
            })}

            {categories.map((cat, i) => {
              const x = getX(i);
              const shortCat = cat.length > 12 ? `${cat.slice(0, 11)}…` : cat;
              const isActiveCat = lineHover?.catIdx === i;
              return shouldAngle ? (
                <g key={cat} transform={`translate(${x}, ${mT + plotH + 12})`}>
                  <text
                    transform="rotate(-25)"
                    textAnchor="end"
                    fontSize="10"
                    fontWeight={isActiveCat ? "700" : "600"}
                    fill={isActiveCat ? "#003BFF" : "#1E293B"}
                  >
                    {shortCat}
                  </text>
                </g>
              ) : (
                <text
                  key={cat}
                  x={x}
                  y={mT + plotH + 20}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={isActiveCat ? "700" : "600"}
                  fill={isActiveCat ? "#003BFF" : "#1E293B"}
                >
                  {shortCat}
                </text>
              );
            })}

            {/* Area tangkap kursor di seluruh kanvas Line/Area agar mudah diarahkan ke garis maupun titik */}
            <rect
              x={mL}
              y={mT}
              width={plotW}
              height={plotH}
              fill="transparent"
              className="cursor-crosshair"
              onMouseMove={(e) => {
                const svgEl = e.currentTarget.ownerSVGElement;
                if (!svgEl) return;
                const rect = svgEl.getBoundingClientRect();
                if (rect.width <= 0 || rect.height <= 0) return;
                const svgX = ((e.clientX - rect.left) / rect.width) * width;
                const svgY = ((e.clientY - rect.top) / rect.height) * height;

                let nearestCat = 0;
                let minDistX = Infinity;
                for (let c = 0; c < categories.length; c++) {
                  const dx = Math.abs(svgX - getX(c));
                  if (dx < minDistX) {
                    minDistX = dx;
                    nearestCat = c;
                  }
                }

                let nearestSeries = 0;
                let minDistY = Infinity;
                for (let sIdx = 0; sIdx < series.length; sIdx++) {
                  const py = mT + plotH - (stackedMatrix[sIdx][nearestCat] / maxVal) * plotH;
                  const dy = Math.abs(svgY - py);
                  if (dy < minDistY) {
                    minDistY = dy;
                    nearestSeries = sIdx;
                  }
                }

                const focusSeries = series[nearestSeries];
                const focusRaw = focusSeries.values[nearestCat] || 0;
                const focusY = mT + plotH - (stackedMatrix[nearestSeries][nearestCat] / maxVal) * plotH;
                const catName = categories[nearestCat];

                const rows: ChartTooltipRow[] = series
                  .map((s, idx) => ({
                    color: SERIES_PALETTE[idx % SERIES_PALETTE.length],
                    label: s.name,
                    valNum: s.values[nearestCat] || 0,
                    value: formatExcelNumber(s.values[nearestCat] || 0, 2),
                    highlight: idx === nearestSeries,
                  }))
                  .sort((a, b) => b.valNum - a.valNum)
                  .slice(0, 8)
                  .map(({ color, label, value, highlight }) => ({
                    color,
                    label,
                    value,
                    highlight,
                  }));

                setLineHover({ catIdx: nearestCat, seriesIdx: nearestSeries });
                setHoverText(`${catName} · ${focusSeries.name}: ${formatExcelNumber(focusRaw, 2)}`);
                setTooltip({
                  title: catName,
                  rows,
                  extra: isStacked
                    ? `Total tumpuk: ${formatExcelNumber(
                        stackedMatrix[series.length - 1][nearestCat] || 0,
                        2
                      )}`
                    : series.length > 8
                    ? `Menampilkan 8 dari ${series.length} seri`
                    : undefined,
                  xFrac: getX(nearestCat) / width,
                  yFrac: focusY / height,
                });
              }}
              onMouseLeave={clearHover}
            />
          </svg>
          <FloatingTooltip tooltip={tooltip} />
        </div>

        {!compact && <TooltipBar text={hoverText} />}
      </div>
    );
  }

  // 4. PIE & DOUGHNUT
  if (category === "pie") {
    const isDonut = subtype === "doughnut";
    const s = series[0];
    const size = 220;
    const cx = 110;
    const cy = 110;
    const rOut = 90;
    const rIn = isDonut ? 48 : 0;
    const total = s.values.reduce((a, b) => a + Math.max(0, b), 0);

    if (total <= 0) {
      return (
        <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 bg-slate-50">
          Semua nilai bernilai 0 pada seri &ldquo;{s.name}&rdquo;, sehingga diagram lingkaran belum dapat dibentuk.
        </div>
      );
    }

    let angleAcc = -Math.PI / 2;

    const pt = (r: number, ang: number) => ({
      x: cx + r * Math.cos(ang),
      y: cy + r * Math.sin(ang),
    });

    return (
      <div className="space-y-3">
        {!compact && (
          <div className="text-center space-y-0.5">
            <div className="text-sm font-semibold text-slate-800">{title}</div>
            <div className="text-[11px] text-slate-500">
              Porsi {yLabel} berdasarkan {xLabel} ({s.name})
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          <div className="sm:col-span-5 flex justify-center">
            <div className="relative w-48 h-48" onMouseLeave={clearHover}>
              <svg viewBox={`0 0 ${size} ${size}`} className="w-48 h-48 select-none">
                {categories.map((cat, idx) => {
                  const val = Math.max(0, s.values[idx] || 0);
                  const frac = val / total;
                  const ang = frac * Math.PI * 2;
                  const a1 = angleAcc;
                  const a2 = angleAcc + ang;
                  angleAcc = a2;
                  if (frac <= 0) return null;

                  const fill = SERIES_PALETTE[idx % SERIES_PALETTE.length];
                  const midAng = a1 + ang / 2;
                  const labelR = isDonut ? (rOut + rIn) / 2 : rOut * 0.62;
                  const labelPos = pt(labelR, midAng);
                  const showSlicePct = frac >= 0.08;
                  const k = `pie_${idx}`;
                  const isActive = activeKey === k;
                  const isDimmed = activeKey !== null && !isActive;

                  if (frac >= 0.999) {
                    return (
                      <g
                        key={cat}
                        className="cursor-pointer"
                        onMouseEnter={() => {
                          const formatted = formatExcelNumber(val, 2);
                          setActiveKey(k);
                          setHoverText(`${cat}: ${formatted} (100.0%)`);
                          setTooltip({
                            title: cat,
                            subtitle: s.name,
                            value: formatted,
                            extra: "Porsi: 100.0%",
                            color: fill,
                            xFrac: 0.5,
                            yFrac: 0.35,
                          });
                        }}
                        onMouseLeave={clearHover}
                      >
                        <circle cx={cx} cy={cy} r={rOut} fill={fill} />
                        {isDonut && <circle cx={cx} cy={cy} r={rIn} fill="#FFFFFF" />}
                        {!isDonut && (
                          <text x={cx} y={cy} textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">
                            100%
                          </text>
                        )}
                      </g>
                    );
                  }

                  const p1 = pt(rOut, a1);
                  const p2 = pt(rOut, a2);
                  const large = ang > Math.PI ? 1 : 0;
                  let d: string;

                  if (isDonut) {
                    const p3 = pt(rIn, a2);
                    const p4 = pt(rIn, a1);
                    d = [
                      `M ${p1.x} ${p1.y}`,
                      `A ${rOut} ${rOut} 0 ${large} 1 ${p2.x} ${p2.y}`,
                      `L ${p3.x} ${p3.y}`,
                      `A ${rIn} ${rIn} 0 ${large} 0 ${p4.x} ${p4.y}`,
                      "Z",
                    ].join(" ");
                  } else {
                    d = [
                      `M ${cx} ${cy}`,
                      `L ${p1.x} ${p1.y}`,
                      `A ${rOut} ${rOut} 0 ${large} 1 ${p2.x} ${p2.y}`,
                      "Z",
                    ].join(" ");
                  }

                  return (
                    <g
                      key={cat}
                      className="cursor-pointer"
                      onMouseEnter={() => {
                        const formatted = formatExcelNumber(val, 2);
                        setActiveKey(k);
                        setHoverText(`${cat}: ${formatted} (${(frac * 100).toFixed(1)}%)`);
                        setTooltip({
                          title: cat,
                          subtitle: s.name,
                          value: formatted,
                          extra: `Porsi: ${(frac * 100).toFixed(1)}%`,
                          color: fill,
                          xFrac: labelPos.x / size,
                          yFrac: labelPos.y / size,
                        });
                      }}
                      onMouseLeave={clearHover}
                    >
                      <path
                        d={d}
                        fill={fill}
                        fillOpacity={isActive ? 1 : isDimmed ? 0.55 : 0.92}
                        stroke={isActive ? "#0F172A" : "#FFFFFF"}
                        strokeWidth={isActive ? 2.5 : 2}
                        className="transition-opacity"
                      />
                      {showSlicePct && (
                        <text
                          x={labelPos.x}
                          y={labelPos.y + 3}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="700"
                          fill="#FFFFFF"
                          className="pointer-events-none"
                        >
                          {`${Math.round(frac * 100)}%`}
                        </text>
                      )}
                    </g>
                  );
                })}
                {isDonut && (
                  <>
                    <text x={cx} y={cy - 2} textAnchor="middle" fontSize="13" fontWeight="700" fill="#1E293B">
                      {formatExcelNumber(total, 1)}
                    </text>
                    <text x={cx} y={cy + 12} textAnchor="middle" fontSize="9" fill="#64748B">
                      Total
                    </text>
                  </>
                )}
              </svg>
              <FloatingTooltip tooltip={tooltip} />
            </div>
          </div>

          <div className="sm:col-span-7 space-y-1 max-h-52 overflow-y-auto pr-1">
            {categories.map((cat, idx) => {
              const val = Math.max(0, s.values[idx] || 0);
              const pct = ((val / total) * 100).toFixed(1);
              const k = `pie_${idx}`;
              const isActive = activeKey === k;
              const fill = SERIES_PALETTE[idx % SERIES_PALETTE.length];
              return (
                <div
                  key={cat}
                  onMouseEnter={() => {
                    const formatted = formatExcelNumber(val, 2);
                    setActiveKey(k);
                    setHoverText(`${cat}: ${formatted} (${pct}%)`);
                  }}
                  onMouseLeave={clearHover}
                  className={`flex items-center justify-between gap-2 px-2.5 py-1 border text-xs cursor-pointer transition-colors ${
                    isActive
                      ? "bg-blue-50 border-blue-400"
                      : "bg-slate-50 border-slate-200/80 hover:bg-slate-100"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 shrink-0 inline-block"
                      style={{ backgroundColor: fill }}
                    />
                    <span className="truncate text-slate-700">{cat}</span>
                  </div>
                  <span className="font-semibold text-slate-800 shrink-0 tabular-nums">
                    {formatExcelNumber(val, 1)} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {!compact && <TooltipBar text={hoverText} />}
      </div>
    );
  }

  // 5. X Y (SCATTER)
  if (category === "scatter") {
    const hasTwoSeries = series.length >= 2;
    const pts = categories.map((cat, idx) => ({
      label: cat,
      x: hasTwoSeries ? series[0].values[idx] || 0 : idx + 1,
      y: hasTwoSeries ? series[1].values[idx] || 0 : series[0].values[idx] || 0,
    }));

    const ys = pts.map((p) => p.y);
    const rawMinY = Math.min(...ys);
    const rawMaxY = Math.max(...ys);
    const spanY = rawMaxY - rawMinY || Math.abs(rawMaxY) || 1;
    const minY = rawMinY >= 0 && rawMinY <= rawMaxY * 0.25 ? 0 : rawMinY - spanY * 0.14;
    const maxY = rawMaxY + spanY * 0.16;
    const rY = maxY - minY || 1;

    const xs = pts.map((p) => p.x);
    const rawMinX = Math.min(...xs);
    const rawMaxX = Math.max(...xs);
    const spanX = rawMaxX - rawMinX || Math.abs(rawMaxX) || 1;
    const minX = hasTwoSeries
      ? rawMinX >= 0 && rawMinX <= rawMaxX * 0.25
        ? 0
        : rawMinX - spanX * 0.14
      : 0.4;
    const maxX = hasTwoSeries ? rawMaxX + spanX * 0.14 : Math.max(categories.length + 0.6, 1.6);
    const rX = maxX - minX || 1;

    const width = 640;
    const height = shouldAngle && !hasTwoSeries ? 365 : 335;
    const mL = 92;
    const mR = 32;
    const mT = 26;
    const mB = shouldAngle && !hasTwoSeries ? 84 : 62;
    const plotW = width - mL - mR;
    const plotH = height - mT - mB;
    const scatterYLabel = hasTwoSeries ? clipLabel(series[1].name, 28) : yLabel;
    const scatterXLabel = hasTwoSeries ? clipLabel(series[0].name, 32) : xLabel;

    // Garis tren linear (OLS) bila ada >= 3 titik pada 2 sumbu numerik
    let trendPts: { x1: number; y1: number; x2: number; y2: number } | null = null;
    if (hasTwoSeries && pts.length >= 3 && rawMaxX > rawMinX) {
      const meanX = xs.reduce((a, b) => a + b, 0) / pts.length;
      const meanY = ys.reduce((a, b) => a + b, 0) / pts.length;
      const num = pts.reduce((s, p) => s + (p.x - meanX) * (p.y - meanY), 0);
      const den = pts.reduce((s, p) => s + (p.x - meanX) ** 2, 0);
      if (den > 0) {
        const slope = num / den;
        const intercept = meanY - slope * meanX;
        const yAtMin = slope * rawMinX + intercept;
        const yAtMax = slope * rawMaxX + intercept;
        trendPts = {
          x1: mL + ((rawMinX - minX) / rX) * plotW,
          y1: mT + plotH - ((yAtMin - minY) / rY) * plotH,
          x2: mL + ((rawMaxX - minX) / rX) * plotW,
          y2: mT + plotH - ((yAtMax - minY) / rY) * plotH,
        };
      }
    }

    return (
      <div className="space-y-3">
        {!compact && <div className="text-center text-sm font-semibold text-slate-800">{title}</div>}

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>
            {hasTwoSeries
              ? `Setiap titik = 1 ${xLabel} · Sumbu X: ${series[0].name} · Sumbu Y: ${series[1].name}`
              : `Sebaran nilai ${series[0].name} per ${xLabel}`}
          </span>
          {trendPts && (
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="w-4 border-t-2 border-dashed border-[#EF4444] inline-block" />
              <span>Garis Tren</span>
            </span>
          )}
        </div>

        <div className="relative" onMouseLeave={clearHover}>
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto select-none">
            <text
              x={16}
              y={mT + plotH / 2}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#475569"
              transform={`rotate(-90, 16, ${mT + plotH / 2})`}
            >
              {scatterYLabel}
            </text>
            <text
              x={mL + plotW / 2}
              y={height - 10}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#475569"
            >
              {scatterXLabel}
            </text>

            {/* Grid horizontal & angka sumbu Y */}
            {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
              const y = mT + plotH * (1 - t);
              const yVal = minY + rY * t;
              return (
                <g key={`y_${i}`}>
                  <line x1={mL} y1={y} x2={mL + plotW} y2={y} stroke="#E2E8F0" strokeDasharray="4 4" />
                  <text x={mL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#64748B">
                    {formatExcelNumber(yVal, 1)}
                  </text>
                </g>
              );
            })}

            {/* Grid vertikal & label/angka sumbu X */}
            {hasTwoSeries
              ? [0, 0.25, 0.5, 0.75, 1].map((t, i) => {
                  const x = mL + plotW * t;
                  const xVal = minX + rX * t;
                  return (
                    <g key={`x_${i}`}>
                      <line x1={x} y1={mT} x2={x} y2={mT + plotH} stroke="#E2E8F0" strokeDasharray="4 4" />
                      <text x={x} y={mT + plotH + 18} textAnchor="middle" fontSize="10" fill="#64748B">
                        {formatExcelNumber(xVal, 1)}
                      </text>
                    </g>
                  );
                })
              : pts.map((p, i) => {
                  const cx = mL + ((p.x - minX) / rX) * plotW;
                  const shortCat = p.label.length > 12 ? `${p.label.slice(0, 11)}…` : p.label;
                  return (
                    <g key={`xc_${p.label}_${i}`}>
                      <line x1={cx} y1={mT} x2={cx} y2={mT + plotH} stroke="#F1F5F9" strokeDasharray="4 4" />
                      {shouldAngle ? (
                        <g transform={`translate(${cx}, ${mT + plotH + 12})`}>
                          <text transform="rotate(-25)" textAnchor="end" fontSize="10" fontWeight="600" fill="#1E293B">
                            {shortCat}
                          </text>
                        </g>
                      ) : (
                        <text x={cx} y={mT + plotH + 18} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#1E293B">
                          {shortCat}
                        </text>
                      )}
                    </g>
                  );
                })}

            <line x1={mL} y1={mT} x2={mL} y2={mT + plotH} stroke="#94A3B8" strokeWidth="1.5" />
            <line x1={mL} y1={mT + plotH} x2={mL + plotW} y2={mT + plotH} stroke="#94A3B8" strokeWidth="1.5" />

            {trendPts && (
              <line
                x1={trendPts.x1}
                y1={trendPts.y1}
                x2={trendPts.x2}
                y2={trendPts.y2}
                stroke="#EF4444"
                strokeWidth="2"
                strokeDasharray="6 4"
                className="pointer-events-none"
              />
            )}

            {/* Garis bantu horizontal & vertikal untuk titik scatter yang di-hover */}
            {axisGuide?.y !== undefined && (
              <g className="pointer-events-none">
                <line
                  x1={mL}
                  y1={axisGuide.y}
                  x2={axisGuide.x ?? mL + plotW}
                  y2={axisGuide.y}
                  stroke="#0F172A"
                  strokeWidth="1"
                  strokeDasharray="4 3"
                  strokeOpacity="0.65"
                />
                {axisGuide.x !== undefined && (
                  <line
                    x1={axisGuide.x}
                    y1={axisGuide.y}
                    x2={axisGuide.x}
                    y2={mT + plotH}
                    stroke="#0F172A"
                    strokeWidth="1"
                    strokeDasharray="4 3"
                    strokeOpacity="0.65"
                  />
                )}
                {axisGuide.yLabel && (
                  <g>
                    <rect
                      x={Math.max(2, mL - 74)}
                      y={axisGuide.y - 9}
                      width={68}
                      height={18}
                      rx={3}
                      fill="#0F172A"
                    />
                    <text
                      x={Math.max(2, mL - 74) + 64}
                      y={axisGuide.y + 3.5}
                      textAnchor="end"
                      fontSize="9.5"
                      fontWeight="700"
                      fill="#FFFFFF"
                    >
                      {clipLabel(axisGuide.yLabel, 11)}
                    </text>
                  </g>
                )}
                {hasTwoSeries && axisGuide.x !== undefined && axisGuide.xLabel && (
                  <g>
                    <rect
                      x={Math.max(mL, Math.min(width - 68, axisGuide.x - 32))}
                      y={mT + plotH + 3}
                      width={64}
                      height={17}
                      rx={3}
                      fill="#0F172A"
                    />
                    <text
                      x={Math.max(mL, Math.min(width - 68, axisGuide.x - 32)) + 32}
                      y={mT + plotH + 14.5}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="700"
                      fill="#FFFFFF"
                    >
                      {clipLabel(axisGuide.xLabel, 11)}
                    </text>
                  </g>
                )}
              </g>
            )}

            {(() => {
              // Hitung posisi label sederhana agar titik yang berdekatan (mis. group B & E) tidak saling bertabrakan
              const placed: { x: number; y: number }[] = [];
              const mapped = pts.map((p, idx) => {
                const cx = mL + ((p.x - minX) / rX) * plotW;
                const cy = mT + plotH - ((p.y - minY) / rY) * plotH;
                const shortPt = p.label.length > 14 ? `${p.label.slice(0, 13)}…` : p.label;
                const nearRight = cx > mL + plotW * 0.82;
                const nearTop = cy < mT + 18;
                const nearBottom = cy > mT + plotH - 18;
                let ly = nearTop ? cy + 16 : cy - 10;
                const estW = Math.max(44, (hasTwoSeries ? shortPt.length : 5) * 6);
                const lx = nearRight ? cx - 9 : cx;
                for (let attempt = 0; attempt < 3; attempt++) {
                  const collides = placed.some(
                    (pl) => Math.abs(pl.x - lx) < estW * 0.9 && Math.abs(pl.y - ly) < 13
                  );
                  if (!collides) break;
                  ly = attempt === 0 && !nearBottom ? cy + 17 : cy - 22;
                }
                placed.push({ x: lx, y: ly });
                return { p, idx, cx, cy, lx, ly, nearRight, shortPt };
              });

              return mapped.map(({ p, idx, cx, cy, lx, ly, nearRight, shortPt }) => {
                const color = hasTwoSeries ? SERIES_PALETTE[idx % SERIES_PALETTE.length] : "#3B82F6";
                const k = `sct_${idx}`;
                const isActive = activeKey === k;
                const isDimmed = activeKey !== null && !isActive;

                return (
                  <g
                    key={p.label + idx}
                    className="cursor-pointer"
                    onMouseEnter={() => {
                      const fmtX = formatExcelNumber(p.x, 2);
                      const fmtY = formatExcelNumber(p.y, 2);
                      setActiveKey(k);
                      setAxisGuide({ x: cx, y: cy, xLabel: fmtX, yLabel: fmtY });
                      setHoverText(
                        hasTwoSeries
                          ? `${p.label} — ${series[0].name}: ${fmtX}, ${series[1].name}: ${fmtY}`
                          : `${p.label}: ${fmtY}`
                      );
                      setTooltip(
                        hasTwoSeries
                          ? {
                              title: p.label,
                              rows: [
                                { color, label: series[0].name, value: fmtX, highlight: true },
                                { color: "#64748B", label: series[1].name, value: fmtY, highlight: true },
                              ],
                              xFrac: cx / width,
                              yFrac: cy / height,
                            }
                          : {
                              title: p.label,
                              subtitle: series[0].name,
                              value: fmtY,
                              color,
                              xFrac: cx / width,
                              yFrac: cy / height,
                            }
                      );
                    }}
                    onMouseLeave={clearHover}
                  >
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isActive ? 8.5 : 6}
                      fill={color}
                      fillOpacity={isActive ? 1 : isDimmed ? 0.45 : 0.9}
                      stroke={isActive ? "#0F172A" : "#FFFFFF"}
                      strokeWidth={isActive ? 2 : 1.5}
                      className="transition-all"
                    />
                    {pts.length <= 14 && (
                      <text
                        x={lx}
                        y={ly}
                        textAnchor={nearRight ? "end" : "middle"}
                        fontSize="10"
                        fontWeight={isActive ? "700" : "600"}
                        fill={isActive ? "#0F172A" : "#334155"}
                        className="pointer-events-none"
                      >
                        {hasTwoSeries ? shortPt : formatExcelNumber(p.y, 1)}
                      </text>
                    )}
                  </g>
                );
              });
            })()}
          </svg>
          <FloatingTooltip tooltip={tooltip} />
        </div>

        {!compact && <TooltipBar text={hoverText} />}
      </div>
    );
  }

  // 6. HISTOGRAM (Distribusi Frekuensi)
  if (category === "histogram") {
    const nums = data.numericValuesForHist;
    if (nums.length === 0) {
      return (
        <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 bg-slate-50">
          Histogram memerlukan minimal 1 kolom angka di area Values.
        </div>
      );
    }

    const minV = Math.min(...nums);
    const maxV = Math.max(...nums);
    const rawSpan = maxV - minV;
    const span = rawSpan > 0 ? rawSpan : Math.max(Math.abs(minV) * 0.2, 1);
    const effMin = rawSpan > 0 ? minV : minV - span / 2;
    const binCount = Math.min(8, Math.max(4, Math.ceil(Math.sqrt(nums.length))));
    const binWidthVal = span / binCount;
    const prec = span < 20 ? 1 : 0;

    const bins = Array.from({ length: binCount }, (_, i) => {
      const bMin = effMin + i * binWidthVal;
      const bMax = bMin + binWidthVal;
      const count = nums.filter((v) =>
        i === binCount - 1 ? v >= bMin && v <= bMax + 1e-9 : v >= bMin && v < bMax
      ).length;
      return {
        label: `${formatExcelNumber(bMin, prec)}–${formatExcelNumber(bMax, prec)}`,
        count,
      };
    });

    const maxCnt = Math.ceil(Math.max(...bins.map((b) => b.count), 1) * 1.15) || 1;
    const width = 640;
    const height = 345;
    const mL = 72;
    const mR = 25;
    const mT = 26;
    const mB = 76;
    const plotW = width - mL - mR;
    const plotH = height - mT - mB;
    const bw = plotW / binCount;
    const histXLabel = data.valueFieldName
      ? `Rentang Nilai (${clipLabel(data.valueFieldName, 26)})`
      : "Rentang Nilai";

    return (
      <div className="space-y-3">
        {!compact && <div className="text-center text-sm font-semibold text-slate-800">{title}</div>}

        <div className="relative" onMouseLeave={clearHover}>
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto select-none">
            <text
              x={16}
              y={mT + plotH / 2}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#475569"
              transform={`rotate(-90, 16, ${mT + plotH / 2})`}
            >
              Frekuensi (Jumlah Data)
            </text>
            <text
              x={mL + plotW / 2}
              y={height - 10}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#475569"
            >
              {histXLabel}
            </text>

            {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
              const y = mT + plotH * (1 - t);
              return (
                <g key={i}>
                  <line x1={mL} y1={y} x2={mL + plotW} y2={y} stroke="#E2E8F0" strokeDasharray="4 4" />
                  <text x={mL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#64748B">
                    {Math.round(maxCnt * t)}
                  </text>
                </g>
              );
            })}
            <line x1={mL} y1={mT} x2={mL} y2={mT + plotH} stroke="#94A3B8" strokeWidth="1.5" />
            <line x1={mL} y1={mT + plotH} x2={mL + plotW} y2={mT + plotH} stroke="#94A3B8" strokeWidth="1.5" />

            {bins.map((b, i) => {
              const bh = (b.count / maxCnt) * plotH;
              const x = mL + i * bw;
              const y = mT + plotH - bh;
              const k = `hist_${i}`;
              const isActive = activeKey === k;
              const isDimmed = activeKey !== null && !isActive;
              return (
                <g
                  key={i}
                  className="cursor-pointer"
                  onMouseEnter={() => {
                    setActiveKey(k);
                    setAxisGuide({ y, yLabel: `${b.count} data` });
                    setHoverText(`Rentang ${b.label}: ${b.count} data`);
                    setTooltip({
                      title: `Rentang ${b.label}`,
                      subtitle: "Frekuensi",
                      value: `${b.count} data`,
                      color: "#3B82F6",
                      xFrac: (x + bw / 2) / width,
                      yFrac: y / height,
                    });
                  }}
                  onMouseLeave={clearHover}
                >
                  <rect
                    x={x}
                    y={y}
                    width={Math.max(4, bw - 0.5)}
                    height={bh}
                    fill="#3B82F6"
                    fillOpacity={isActive ? 1 : isDimmed ? 0.55 : 0.86}
                    stroke={isActive ? "#0F172A" : "#FFFFFF"}
                    strokeWidth={isActive ? 1.5 : 1}
                    className="transition-opacity"
                  />
                  {b.count > 0 && (
                    <text x={x + bw / 2} y={y - 5} textAnchor="middle" fontSize="10" fontWeight="700" fill="#1E293B">
                      {b.count}
                    </text>
                  )}
                  <g transform={`translate(${x + bw / 2}, ${mT + plotH + 12})`}>
                    <text transform="rotate(-25)" textAnchor="end" fontSize="9" fill="#64748B">
                      {b.label}
                    </text>
                  </g>
                </g>
              );
            })}

            {axisGuide?.y !== undefined && (
              <g className="pointer-events-none">
                <line
                  x1={mL}
                  y1={axisGuide.y}
                  x2={mL + plotW}
                  y2={axisGuide.y}
                  stroke="#0F172A"
                  strokeWidth="1"
                  strokeDasharray="4 3"
                  strokeOpacity="0.6"
                />
              </g>
            )}
          </svg>
          <FloatingTooltip tooltip={tooltip} />
        </div>

        {!compact && <TooltipBar text={hoverText} />}
      </div>
    );
  }

  // 7. TREEMAP (Proporsi Kotak Hierarki - Luas Proporsional)
  const sTree = series[0];
  const treeTotal = sTree.values.reduce((a, b) => a + Math.max(0, b), 0);
  if (treeTotal <= 0) {
    return (
      <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 bg-slate-50">
        Semua nilai bernilai 0 pada seri &ldquo;{sTree.name}&rdquo;, sehingga Treemap belum dapat dibentuk.
      </div>
    );
  }

  const treeItems: TreeNodeItem[] = categories
    .map((cat, idx) => {
      const val = Math.max(0, sTree.values[idx] || 0);
      return {
        label: cat,
        val,
        pct: (val / treeTotal) * 100,
        color: SERIES_PALETTE[idx % SERIES_PALETTE.length],
      };
    })
    .filter((it) => it.val > 0)
    .sort((a, b) => b.val - a.val);

  const tmW = 620;
  const tmH = 260;
  const treeRects = layoutProportionalTreemap(treeItems, 0, 0, tmW, tmH);

  return (
    <div className="space-y-3">
      {!compact && (
        <div className="text-center space-y-0.5">
          <div className="text-sm font-semibold text-slate-800">{title}</div>
          <div className="text-[11px] text-slate-500">
            Luas kotak sebanding dengan porsi {yLabel} per {xLabel} ({sTree.name})
          </div>
        </div>
      )}

      <div className="relative" onMouseLeave={clearHover}>
        <svg
          viewBox={`0 0 ${tmW} ${tmH}`}
          className="w-full h-auto border border-slate-200 bg-slate-100 select-none"
        >
          {treeRects.map((rc) => {
            const showLabel = rc.w >= 72 && rc.h >= 40;
            const showSub = rc.w >= 86 && rc.h >= 56;
            const shortTitle =
              rc.item.label.length > Math.floor(rc.w / 8)
                ? `${rc.item.label.slice(0, Math.max(4, Math.floor(rc.w / 8) - 1))}…`
                : rc.item.label;
            const k = `tm_${rc.item.label}`;
            const isActive = activeKey === k;
            const isDimmed = activeKey !== null && !isActive;
            return (
              <g
                key={rc.item.label}
                className="cursor-pointer"
                onMouseEnter={() => {
                  const formatted = formatExcelNumber(rc.item.val, 2);
                  setActiveKey(k);
                  setHoverText(`${rc.item.label}: ${formatted} (${rc.item.pct.toFixed(1)}%)`);
                  setTooltip({
                    title: rc.item.label,
                    subtitle: sTree.name,
                    value: formatted,
                    extra: `Porsi: ${rc.item.pct.toFixed(1)}%`,
                    color: rc.item.color,
                    xFrac: (rc.x + rc.w / 2) / tmW,
                    yFrac: (rc.y + rc.h / 2) / tmH,
                  });
                }}
                onMouseLeave={clearHover}
              >
                <rect
                  x={rc.x + 1}
                  y={rc.y + 1}
                  width={Math.max(1, rc.w - 2)}
                  height={Math.max(1, rc.h - 2)}
                  fill={rc.item.color}
                  fillOpacity={isActive ? 1 : isDimmed ? 0.58 : 0.9}
                  stroke={isActive ? "#0F172A" : "#FFFFFF"}
                  strokeWidth={isActive ? 2.5 : 1.5}
                  className="transition-opacity"
                />
                {showLabel && (
                  <text
                    x={rc.x + 10}
                    y={rc.y + 22}
                    fontSize="12"
                    fontWeight="700"
                    fill="#FFFFFF"
                    className="pointer-events-none"
                  >
                    {shortTitle}
                  </text>
                )}
                {showSub && (
                  <text
                    x={rc.x + 10}
                    y={rc.y + 40}
                    fontSize="11"
                    fontWeight="600"
                    fill="#FFFFFF"
                    fillOpacity="0.92"
                    className="pointer-events-none"
                  >
                    {`${formatExcelNumber(rc.item.val, 1)} (${rc.item.pct.toFixed(1)}%)`}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        <FloatingTooltip tooltip={tooltip} />
      </div>

      {!compact && <TooltipBar text={hoverText} />}
    </div>
  );
};

const FloatingTooltip: React.FC<{ tooltip: ChartTooltipData | null }> = ({ tooltip }) => {
  if (!tooltip) return null;

  const leftPct = Math.max(2, Math.min(98, tooltip.xFrac * 100));
  const topPct = Math.max(2, Math.min(98, tooltip.yFrac * 100));
  const flipLeft = tooltip.xFrac > 0.62;
  const alignLeft = tooltip.xFrac < 0.3;
  const flipDown = tooltip.yFrac < 0.38;

  const translateX = flipLeft ? "-100%" : alignLeft ? "0%" : "-50%";
  const offsetX = flipLeft ? -10 : alignLeft ? 10 : 0;
  const translateY = flipDown ? "0%" : "-100%";
  const offsetY = flipDown ? 12 : -12;

  return (
    <div
      style={{
        left: `${leftPct}%`,
        top: `${topPct}%`,
        transform: `translate(calc(${translateX} + ${offsetX}px), calc(${translateY} + ${offsetY}px))`,
      }}
      className="absolute z-20 pointer-events-none min-w-[140px] max-w-[235px] bg-slate-900/95 text-white border border-slate-700 rounded-md shadow-xl px-2.5 py-2 text-[11px] leading-snug"
    >
      <div className="font-bold text-white border-b border-slate-700/80 pb-1 mb-1 truncate">
        {tooltip.title}
      </div>

      {tooltip.rows && tooltip.rows.length > 0 ? (
        <div className="space-y-0.5">
          {tooltip.rows.map((r, i) => (
            <div
              key={`${r.label}_${i}`}
              className={`flex items-center justify-between gap-2.5 rounded px-1 py-0.5 ${
                r.highlight ? "bg-slate-800 text-white font-bold" : "text-slate-300"
              }`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-2 h-2 shrink-0 rounded-full inline-block"
                  style={{ backgroundColor: r.color }}
                />
                <span className="truncate">{r.label}</span>
              </span>
              <span className="tabular-nums shrink-0">{r.value}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 min-w-0 text-slate-300">
            {tooltip.color && (
              <span
                className="w-2 h-2 shrink-0 rounded-full inline-block"
                style={{ backgroundColor: tooltip.color }}
              />
            )}
            <span className="truncate">{tooltip.subtitle || "Nilai"}</span>
          </span>
          <span className="font-bold text-white tabular-nums shrink-0">{tooltip.value}</span>
        </div>
      )}

      {tooltip.extra && (
        <div className="text-[10px] text-slate-400 mt-1 pt-1 border-t border-slate-700/60">
          {tooltip.extra}
        </div>
      )}
    </div>
  );
};

const TooltipBar: React.FC<{ text: string | null }> = ({ text }) => (
  <div className="flex items-center gap-2 bg-slate-50 px-3.5 py-2 text-xs text-slate-600 border border-slate-200/70">
    <Info className="h-3.5 w-3.5 text-blue-500 shrink-0" />
    <span>{text || "Arahkan kursor ke elemen grafik untuk melihat detail nilainya."}</span>
  </div>
);
