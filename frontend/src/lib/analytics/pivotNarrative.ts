import { apiFetch, isBackendConfigured } from "@/lib/api/client";
import { formatExcelNumber } from "./pivotEngine";
import type {
  ExcelPivotResult,
  ExcelPivotRowNode,
  ExcelPivotState,
  PivotChartConfig,
  PivotChartData,
  PivotNarrativeLang,
  PivotNarrativeMode,
  PivotNarrativeState,
  WorkspaceDataset,
} from "./types";

export const SUBTYPE_READABLE_MAP: Record<string, string> = {
  clustered_column: "Clustered Column",
  stacked_column: "Stacked Column",
  stacked_column_100: "100% Stacked Column",
  line: "Line",
  line_markers: "Line with Markers",
  stacked_line: "Stacked Line",
  pie: "Pie",
  doughnut: "Doughnut",
  clustered_bar: "Clustered Bar",
  stacked_bar: "Stacked Bar",
  stacked_bar_100: "100% Stacked Bar",
  area: "Area",
  stacked_area: "Stacked Area",
  scatter: "X Y (Scatter)",
  histogram: "Histogram",
  column_line: "Combo (Column - Line)",
  treemap: "Treemap",
};

export function createEmptyNarrativeState(
  lang: PivotNarrativeLang = "id"
): PivotNarrativeState {
  return {
    open: false,
    lang,
    loading: false,
    narrativeId: null,
    narrativeEn: null,
    provider: null,
    error: null,
    stale: false,
  };
}

export interface PivotNarrativePayload {
  mode: PivotNarrativeMode;
  lang: PivotNarrativeLang;
  source_text?: string | null;
  source_lang?: PivotNarrativeLang | null;
  dataset_name: string;
  total_rows: number;
  filtered_rows: number;
  filters: { field: string; selected_values: string[] }[];
  rows_fields: string[];
  columns_fields: string[];
  values_fields: { label: string; aggregation: string; field: string }[];
  column_headers: string[];
  grand_totals: Record<string, number | null>;
  row_highlights: {
    level: number;
    label: string;
    primary_value: number | null;
    values: Record<string, number | null>;
  }[];
  charts: {
    id: string;
    index: number;
    category: string;
    subtype: string;
    subtype_label: string;
    title: string;
  }[];
  chart_data: {
    categories: string[];
    series: { name: string; values: number[] }[];
    numeric_values_count: number;
  } | null;
}

function collectCompactRowHighlights(
  nodes: ExcelPivotRowNode[],
  colDefs: ExcelPivotResult["colDefs"],
  out: PivotNarrativePayload["row_highlights"],
  maxItems = 35
): void {
  for (const node of nodes) {
    if (out.length >= maxItems) return;
    const namedValues: Record<string, number | null> = {};
    colDefs.forEach((cd) => {
      namedValues[cd.label] = node.cells[cd.key] ?? null;
    });
    const firstColKey = colDefs[colDefs.length - 1]?.key || colDefs[0]?.key;
    out.push({
      level: node.level,
      label: node.path.join(" > ") || node.label,
      primary_value: firstColKey ? node.cells[firstColKey] ?? null : null,
      values: namedValues,
    });
    if (node.children.length > 0 && out.length < maxItems) {
      collectCompactRowHighlights(node.children, colDefs, out, maxItems);
    }
  }
}

export function buildPivotNarrativePayload(params: {
  mode: PivotNarrativeMode;
  lang: PivotNarrativeLang;
  sourceText?: string | null;
  sourceLang?: PivotNarrativeLang | null;
  dataset: WorkspaceDataset;
  pivotState: ExcelPivotState;
  pivotResult: ExcelPivotResult;
  chartData: PivotChartData;
  charts: PivotChartConfig[];
  targetChart?: PivotChartConfig | null;
  targetChartIndex?: number;
}): PivotNarrativePayload {
  const {
    mode,
    lang,
    sourceText,
    sourceLang,
    dataset,
    pivotState,
    pivotResult,
    chartData,
    charts,
    targetChart,
    targetChartIndex,
  } = params;

  const grandTotals: Record<string, number | null> = {};
  pivotResult.colDefs.forEach((cd) => {
    grandTotals[cd.label] = pivotResult.grandTotals[cd.key] ?? null;
  });

  const rowHighlights: PivotNarrativePayload["row_highlights"] = [];
  collectCompactRowHighlights(pivotResult.rowTree, pivotResult.colDefs, rowHighlights, 35);

  const selectedCharts =
    mode === "single_chart" && targetChart
      ? [
          {
            id: targetChart.id,
            index: (targetChartIndex ?? 0) + 1,
            category: targetChart.category,
            subtype: targetChart.subtype,
            subtype_label: SUBTYPE_READABLE_MAP[targetChart.subtype] || targetChart.subtype,
            title: targetChart.title,
          },
        ]
      : charts.map((c, idx) => ({
          id: c.id,
          index: idx + 1,
          category: c.category,
          subtype: c.subtype,
          subtype_label: SUBTYPE_READABLE_MAP[c.subtype] || c.subtype,
          title: c.title,
        }));

  return {
    mode,
    lang,
    source_text: sourceText ?? null,
    source_lang: sourceLang ?? null,
    dataset_name: dataset.name,
    total_rows: dataset.rowCount,
    filtered_rows: pivotResult.filteredRowCount,
    filters: pivotState.filters.map((f) => ({
      field: f,
      selected_values: pivotState.valueFilters[f] || [],
    })),
    rows_fields: pivotState.rows,
    columns_fields: pivotState.columns,
    values_fields: pivotState.values.map((v) => ({
      label: `${v.aggregation.toUpperCase()} ${v.field}`,
      aggregation: v.aggregation,
      field: v.field,
    })),
    column_headers: pivotResult.colDefs.map((cd) => cd.label),
    grand_totals: grandTotals,
    row_highlights: rowHighlights,
    charts: selectedCharts,
    chart_data:
      mode === "single_chart"
        ? {
            categories: chartData.categories.slice(0, 30),
            series: chartData.series.slice(0, 12).map((s) => ({
              name: s.name,
              values: s.values.slice(0, 30),
            })),
            numeric_values_count: chartData.numericValuesForHist.length,
          }
        : null,
  };
}

/**
 * Fallback narasi deterministik lokal ketika mode demo offline atau koneksi backend gagal.
 */
export function buildLocalPivotNarrative(payload: PivotNarrativePayload): string {
  const isId = payload.lang === "id";
  const totalsText =
    Object.entries(payload.grand_totals)
      .filter(([, val]) => val !== null)
      .map(([k, val]) => `${k}: ${formatExcelNumber(val, 2)}`)
      .join(", ") || "-";

  if (payload.mode === "single_chart" && payload.charts[0]) {
    const ch = payload.charts[0];
    const cats = payload.chart_data?.categories || [];
    const s0 = payload.chart_data?.series?.[0];
    const ranked =
      s0 && cats.length > 0
        ? cats
            .map((name, i) => ({ name, val: s0.values[i] ?? 0 }))
            .sort((a, b) => b.val - a.val)
        : [];
    const top = ranked[0];
    const low = ranked[ranked.length - 1];

    if (isId) {
      return (
        `### 1. Ringkasan Grafik ${ch.subtype_label}\n` +
        `Grafik **${ch.title}** (${ch.subtype_label}) menampilkan distribusi dari dataset **${payload.dataset_name}** (${payload.filtered_rows} dari ${payload.total_rows} baris aktif).\n\n` +
        `### 2. Perbandingan Kategori Utama\n` +
        (top
          ? `- **Tertinggi**: ${top.name} (${formatExcelNumber(top.val, 2)})\n` +
            (low && ranked.length > 1
              ? `- **Terendah**: ${low.name} (${formatExcelNumber(low.val, 2)})\n`
              : "")
          : "") +
        `- **Grand Total PivotTable**: ${totalsText}\n\n` +
        `### 3. Rekomendasi Praktis\n` +
        `- **Evaluasi Porsi & Selisih**: Fokuskan peninjauan pada selisih antara kategori dominan dan kategori terendah yang tampak pada grafik ${ch.subtype_label}.`
      );
    }

    return (
      `### 1. ${ch.subtype_label} Chart Overview\n` +
      `Chart **${ch.title}** (${ch.subtype_label}) visualizes data from **${payload.dataset_name}** (${payload.filtered_rows} of ${payload.total_rows} active rows).\n\n` +
      `### 2. Key Visual Takeaways\n` +
      (top
        ? `- **Highest**: ${top.name} (${formatExcelNumber(top.val, 2)})\n` +
          (low && ranked.length > 1
            ? `- **Lowest**: ${low.name} (${formatExcelNumber(low.val, 2)})\n`
            : "")
        : "") +
      `- **PivotTable Grand Total**: ${totalsText}\n\n` +
      `### 3. Actionable Note\n` +
      `- **Compare Leaders vs Laggards**: Inspect what drives top categories on this ${ch.subtype_label} view compared with trailing segments.`
    );
  }

  const level0 = payload.row_highlights
    .filter((r) => r.level === 0 && r.primary_value !== null)
    .sort((a, b) => (b.primary_value ?? 0) - (a.primary_value ?? 0));

  const chartsSummary =
    payload.charts.length > 0
      ? payload.charts.map((c) => `#${c.index} ${c.subtype_label}`).join(", ")
      : isId
      ? "Belum ada PivotChart terpasang"
      : "No PivotCharts inserted yet";

  if (isId) {
    return (
      `### 1. Ringkasan Eksekutif PivotTable\n` +
      `PivotTable dari dataset **${payload.dataset_name}** merangkum **${payload.filtered_rows}** dari total **${payload.total_rows}** baris dengan Grand Total **${totalsText}**.\n\n` +
      `### 2. Sorotan Peringkat & Konteks Grafik\n` +
      `Grafik aktif yang terhubung saat ini: **${chartsSummary}**.\n` +
      level0
        .slice(0, 4)
        .map((r) => `- **${r.label}**: ${formatExcelNumber(r.primary_value, 2)}`)
        .join("\n") +
      `\n\n### 3. Rekomendasi Tindak Lanjut\n` +
      `- **Prioritas Evaluasi**: Tinjau kategori teratas dan paling rendah pada PivotTable di atas untuk menentukan fokus perbaikan atau alokasi sumber daya.`
    );
  }

  return (
    `### 1. PivotTable Executive Summary\n` +
    `PivotTable for **${payload.dataset_name}** summarizes **${payload.filtered_rows}** of **${payload.total_rows}** rows with Grand Totals **${totalsText}**.\n\n` +
    `### 2. Top Rankings & Active Chart Context\n` +
    `Currently active PivotCharts: **${chartsSummary}**.\n` +
    level0
      .slice(0, 4)
      .map((r) => `- **${r.label}**: ${formatExcelNumber(r.primary_value, 2)}`)
      .join("\n") +
    `\n\n### 3. Actionable Recommendations\n` +
    `- **Focus Segments**: Compare the highest-performing groups against trailing groups above to prioritize next actions.`
  );
}

export async function requestPivotNarrative(
  payload: PivotNarrativePayload
): Promise<{
  narrative: string;
  provider: "ai" | "fallback" | "local";
  warning?: string;
}> {
  if (!isBackendConfigured()) {
    return {
      narrative: buildLocalPivotNarrative(payload),
      provider: "local",
    };
  }

  try {
    const res = await apiFetch<{
      narrative: string;
      provider?: string;
    }>("/api/v1/pivot/narrative", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    if (res?.narrative && res.narrative.trim()) {
      return {
        narrative: res.narrative.trim(),
        provider: res.provider === "ai" ? "ai" : "fallback",
      };
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal menghubungi AI backend";
    return {
      narrative: buildLocalPivotNarrative(payload),
      provider: "local",
      warning: `Menggunakan ringkasan lokal (${msg})`,
    };
  }

  return {
    narrative: buildLocalPivotNarrative(payload),
    provider: "local",
  };
}
