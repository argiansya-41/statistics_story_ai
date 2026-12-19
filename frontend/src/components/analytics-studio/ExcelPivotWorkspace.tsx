"use client";

import React, { useMemo, useRef, useState } from "react";
import { PivotFieldsSidebar } from "./PivotFieldsSidebar";
import { FloatingPivotChartWindow } from "./FloatingPivotChartWindow";
import { InsertChartModal } from "./InsertChartModal";
import { PivotNarrativePanel } from "./PivotNarrativePanel";
import {
  applyExcelValueFilters,
  computeExcelPivot,
  createPivotChartConfig,
  downloadAsCSV,
  extractPivotChartData,
  formatExcelNumber,
  getUniqueFieldValues,
} from "@/lib/analytics/pivotEngine";
import {
  buildPivotNarrativePayload,
  createEmptyNarrativeState,
  requestPivotNarrative,
} from "@/lib/analytics/pivotNarrative";
import type {
  ExcelPivotRowNode,
  ExcelPivotState,
  PivotChartConfig,
  PivotNarrativeLang,
  PivotNarrativeState,
  WorkspaceDataset,
} from "@/lib/analytics/types";
import {
  BarChart3,
  ChevronDown,
  Download,
  Filter,
  Minus,
  Plus,
  RefreshCw,
  Sparkles,
  Table2,
  X,
} from "lucide-react";

interface ExcelPivotWorkspaceProps {
  dataset: WorkspaceDataset;
  pivotState: ExcelPivotState;
  charts: PivotChartConfig[];
  onChangePivotState: (next: ExcelPivotState) => void;
  onChangeCharts: (next: PivotChartConfig[]) => void;
  onResetFields: () => void;
  onBackToStep1: () => void;
}

const SUBTYPE_READABLE: Record<string, string> = {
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

const DEFAULT_NEW_CHART: PivotChartConfig = {
  id: "new_chart",
  visible: false,
  inserted: false,
  category: "column",
  subtype: "clustered_column",
  title: "Total",
};

export const ExcelPivotWorkspace: React.FC<ExcelPivotWorkspaceProps> = ({
  dataset,
  pivotState,
  charts,
  onChangePivotState,
  onChangeCharts,
  onResetFields,
  onBackToStep1,
}) => {
  const [showSourceTable, setShowSourceTable] = useState<boolean>(true);
  const [insertChartOpen, setInsertChartOpen] = useState<boolean>(false);
  const [editingChartId, setEditingChartId] = useState<string | null>(null);
  // Persis Excel: semua nested Rows terbuka (expanded) secara default kecuali user klik [-] untuk menutupnya
  const [collapsedRowKeys, setCollapsedRowKeys] = useState<Set<string>>(new Set());
  const [openFilterPopup, setOpenFilterPopup] = useState<string | null>(null);

  // Urutan tumpukan fokus, posisi bawah & minimize jendela mengambang PivotChart
  const canvasAreaRef = useRef<HTMLDivElement | null>(null);
  const [windowOrder, setWindowOrder] = useState<string[]>([]);
  const [minimizedChartIds, setMinimizedChartIds] = useState<Set<string>>(new Set());
  const [chartBottoms, setChartBottoms] = useState<Record<string, number>>({});

  // State Narasi AI Utama (PivotTable + Konteks Grafik) & Narasi per Kartu Chart (Opsi 2)
  const [mainNarrative, setMainNarrative] = useState<PivotNarrativeState>(() =>
    createEmptyNarrativeState("id")
  );
  const [mainNarrativeMeta, setMainNarrativeMeta] = useState<{
    tableSig: string;
    chartsSig: string;
  } | null>(null);
  const [chartNarratives, setChartNarratives] = useState<Record<string, PivotNarrativeState>>({});
  const [chartNarrativeMeta, setChartNarrativeMeta] = useState<
    Record<string, { tableSig: string; chartSig: string }>
  >({});

  const bringChartToFront = (chartId: string) => {
    setWindowOrder((prev) => {
      if (prev[prev.length - 1] === chartId) return prev;
      return [...prev.filter((id) => id !== chartId), chartId];
    });
  };

  const toggleMinimizeChart = (chartId: string) => {
    setMinimizedChartIds((prev) => {
      const next = new Set(prev);
      if (next.has(chartId)) {
        next.delete(chartId);
      } else {
        next.add(chartId);
      }
      return next;
    });
    bringChartToFront(chartId);
  };

  const pivotResult = useMemo(
    () => computeExcelPivot(dataset.rows, pivotState),
    [dataset.rows, pivotState]
  );

  const hasActiveFilter = useMemo(
    () => Object.values(pivotState.valueFilters).some((v) => Array.isArray(v)),
    [pivotState.valueFilters]
  );

  const activeFilteredRowsSet = useMemo(() => {
    if (!hasActiveFilter) return null;
    return new Set(applyExcelValueFilters(dataset.rows, pivotState.valueFilters));
  }, [hasActiveFilter, dataset.rows, pivotState.valueFilters]);

  const chartData = useMemo(
    () => extractPivotChartData(pivotResult, dataset.rows, pivotState),
    [pivotResult, dataset.rows, pivotState]
  );

  const pivotSignature = useMemo(
    () =>
      JSON.stringify({
        ds: `${dataset.name}:${dataset.rowCount}`,
        filters: pivotState.filters,
        columns: pivotState.columns,
        rows: pivotState.rows,
        values: pivotState.values.map((v) => `${v.field}:${v.aggregation}`),
        valueFilters: pivotState.valueFilters,
      }),
    [dataset.name, dataset.rowCount, pivotState]
  );

  const chartsSignature = useMemo(
    () => charts.map((c) => `${c.id}:${c.subtype}:${c.title}`).join("|"),
    [charts]
  );

  const openAddChartModal = () => {
    setEditingChartId(null);
    setInsertChartOpen(true);
  };

  const openEditChartModal = (chartId: string) => {
    setEditingChartId(chartId);
    setInsertChartOpen(true);
  };

  const activeModalConfig = useMemo(() => {
    if (editingChartId) {
      return charts.find((c) => c.id === editingChartId) || DEFAULT_NEW_CHART;
    }
    return DEFAULT_NEW_CHART;
  }, [editingChartId, charts]);

  const handleConfirmChartModal = (next: PivotChartConfig) => {
    if (editingChartId) {
      onChangeCharts(
        charts.map((c) =>
          c.id === editingChartId ? { ...next, id: editingChartId, visible: true, inserted: true } : c
        )
      );
      bringChartToFront(editingChartId);
    } else {
      const added = createPivotChartConfig({
        visible: true,
        inserted: true,
        category: next.category,
        subtype: next.subtype,
        title: next.title,
      });
      onChangeCharts([...charts, added]);
      setWindowOrder((prev) => [...prev.filter((id) => id !== added.id), added.id]);
      const initBottom = 36 + (charts.length % 5) * 32 + 440;
      setChartBottoms((prev) => ({ ...prev, [added.id]: initBottom }));
      if (typeof window !== "undefined") {
        window.requestAnimationFrame(() => {
          canvasAreaRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
      }
    }
    setInsertChartOpen(false);
    setEditingChartId(null);
  };

  const handleRemoveChart = (chartId: string) => {
    onChangeCharts(charts.filter((c) => c.id !== chartId));
    setWindowOrder((prev) => prev.filter((id) => id !== chartId));
    setChartBottoms((prev) => {
      if (!(chartId in prev)) return prev;
      const copy = { ...prev };
      delete copy[chartId];
      return copy;
    });
    setMinimizedChartIds((prev) => {
      if (!prev.has(chartId)) return prev;
      const next = new Set(prev);
      next.delete(chartId);
      return next;
    });
    setChartNarratives((prev) => {
      if (!(chartId in prev)) return prev;
      const copy = { ...prev };
      delete copy[chartId];
      return copy;
    });
    setChartNarrativeMeta((prev) => {
      if (!(chartId in prev)) return prev;
      const copy = { ...prev };
      delete copy[chartId];
      return copy;
    });
  };

  const handleResetAllWorkspace = () => {
    setCollapsedRowKeys(new Set());
    setWindowOrder([]);
    setMinimizedChartIds(new Set());
    setChartBottoms({});
    setMainNarrative(createEmptyNarrativeState("id"));
    setMainNarrativeMeta(null);
    setChartNarratives({});
    setChartNarrativeMeta({});
    onResetFields();
  };

  const canvasMinHeight = useMemo(() => {
    if (pivotResult.isEmptyConfig || charts.length === 0) return 540;
    const activeBottoms = charts
      .filter((c) => !minimizedChartIds.has(c.id))
      .map((c, idx) => chartBottoms[c.id] ?? 14 + (idx % 5) * 32 + 440);
    const maxB = activeBottoms.length > 0 ? Math.max(...activeBottoms) : 0;
    return Math.max(760, maxB + 360);
  }, [pivotResult.isEmptyConfig, charts, minimizedChartIds, chartBottoms]);

  const isMainStale = Boolean(
    mainNarrativeMeta &&
      (mainNarrative.narrativeId || mainNarrative.narrativeEn) &&
      (mainNarrativeMeta.tableSig !== pivotSignature ||
        mainNarrativeMeta.chartsSig !== chartsSignature)
  );

  const mainNarrativeDisplay: PivotNarrativeState = useMemo(
    () => ({ ...mainNarrative, stale: isMainStale }),
    [mainNarrative, isMainStale]
  );

  const handleGenerateMainNarrative = async (
    lang: PivotNarrativeLang = mainNarrative.lang,
    forceRegen = false
  ) => {
    if (pivotResult.isEmptyConfig) return;
    const cached = lang === "id" ? mainNarrative.narrativeId : mainNarrative.narrativeEn;
    if (cached && !isMainStale && !forceRegen) {
      setMainNarrative((prev) => ({ ...prev, open: true, lang }));
      return;
    }

    const otherLang: PivotNarrativeLang = lang === "id" ? "en" : "id";
    const otherCached =
      otherLang === "id" ? mainNarrative.narrativeId : mainNarrative.narrativeEn;
    const useTranslation = Boolean(!forceRegen && !isMainStale && otherCached);

    setMainNarrative((prev) => ({
      ...prev,
      open: true,
      lang,
      loading: true,
      error: null,
    }));

    const payload = buildPivotNarrativePayload({
      mode: "table_and_charts",
      lang,
      sourceText: useTranslation ? otherCached : null,
      sourceLang: useTranslation ? otherLang : null,
      dataset,
      pivotState,
      pivotResult,
      chartData,
      charts,
    });
    const res = await requestPivotNarrative(payload);

    setMainNarrativeMeta({ tableSig: pivotSignature, chartsSig: chartsSignature });
    setMainNarrative((prev) => ({
      ...prev,
      open: true,
      lang,
      loading: false,
      provider: res.provider,
      error: res.warning || null,
      ...(lang === "id"
        ? {
            narrativeId: res.narrative,
            ...(forceRegen || isMainStale ? { narrativeEn: null } : {}),
          }
        : {
            narrativeEn: res.narrative,
            ...(forceRegen || isMainStale ? { narrativeId: null } : {}),
          }),
    }));
  };

  const handleGenerateChartNarrative = async (
    chart: PivotChartConfig,
    chartIndex: number,
    lang: PivotNarrativeLang = "id",
    forceRegen = false
  ) => {
    if (pivotResult.isEmptyConfig) return;
    const existing = chartNarratives[chart.id] || createEmptyNarrativeState(lang);
    const meta = chartNarrativeMeta[chart.id];
    const chartSig = `${chart.subtype}:${chart.title}`;
    const stale = Boolean(
      meta &&
        (existing.narrativeId || existing.narrativeEn) &&
        (meta.tableSig !== pivotSignature || meta.chartSig !== chartSig)
    );
    const cached = lang === "id" ? existing.narrativeId : existing.narrativeEn;

    if (cached && !stale && !forceRegen) {
      setChartNarratives((prev) => ({
        ...prev,
        [chart.id]: { ...existing, open: true, lang },
      }));
      return;
    }

    const otherLang: PivotNarrativeLang = lang === "id" ? "en" : "id";
    const otherCached =
      otherLang === "id" ? existing.narrativeId : existing.narrativeEn;
    const useTranslation = Boolean(!forceRegen && !stale && otherCached);

    setChartNarratives((prev) => ({
      ...prev,
      [chart.id]: { ...existing, open: true, lang, loading: true, error: null },
    }));

    const payload = buildPivotNarrativePayload({
      mode: "single_chart",
      lang,
      sourceText: useTranslation ? otherCached : null,
      sourceLang: useTranslation ? otherLang : null,
      dataset,
      pivotState,
      pivotResult,
      chartData,
      charts,
      targetChart: chart,
      targetChartIndex: chartIndex,
    });
    const res = await requestPivotNarrative(payload);

    setChartNarrativeMeta((prev) => ({
      ...prev,
      [chart.id]: { tableSig: pivotSignature, chartSig },
    }));
    setChartNarratives((prev) => {
      const latest = prev[chart.id] || createEmptyNarrativeState(lang);
      return {
        ...prev,
        [chart.id]: {
          ...latest,
          open: true,
          lang,
          loading: false,
          provider: res.provider,
          error: res.warning || null,
          ...(lang === "id"
            ? {
                narrativeId: res.narrative,
                ...(forceRegen || stale ? { narrativeEn: null } : {}),
              }
            : {
                narrativeEn: res.narrative,
                ...(forceRegen || stale ? { narrativeId: null } : {}),
              }),
        },
      };
    });
  };

  const toggleExpandRow = (key: string) => {
    setCollapsedRowKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // Checklist Filter Dropdown gaya Excel untuk kuadran Filters, Row Labels, dan Column Labels
  const renderFieldFilterPopover = (field: string) => {
    const allVals = getUniqueFieldValues(dataset.rows, field, 200);
    const activeAllowed = pivotState.valueFilters[field];
    const isAllSelected = !activeAllowed || activeAllowed.length === allVals.length;
    const selectedSet = new Set(activeAllowed || allVals);

    const toggleVal = (val: string) => {
      const nextSet = new Set(selectedSet);
      if (nextSet.has(val)) nextSet.delete(val);
      else nextSet.add(val);

      const nextFilters = { ...pivotState.valueFilters };
      if (nextSet.size === allVals.length) {
        delete nextFilters[field];
      } else {
        nextFilters[field] = Array.from(nextSet);
      }
      onChangePivotState({ ...pivotState, valueFilters: nextFilters });
    };

    const toggleAll = () => {
      const nextFilters = { ...pivotState.valueFilters };
      if (isAllSelected) {
        nextFilters[field] = [];
      } else {
        delete nextFilters[field];
      }
      onChangePivotState({ ...pivotState, valueFilters: nextFilters });
    };

    return (
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute left-0 top-full mt-1 z-40 w-56 bg-white border border-black shadow-[4px_4px_0px_#000000] p-2 text-xs font-sans text-black"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-1.5 mb-1.5">
          <span className="font-bold text-[11px]">Filter: {field}</span>
          <button
            type="button"
            onClick={() => setOpenFilterPopup(null)}
            className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer"
          >
            Tutup
          </button>
        </div>

        <label className="flex items-center gap-2 px-1.5 py-1 hover:bg-slate-100 cursor-pointer font-semibold border-b border-slate-100">
          <input
            type="checkbox"
            checked={isAllSelected}
            onChange={toggleAll}
            className="accent-[#217346] cursor-pointer"
          />
          <span>(Select All)</span>
        </label>

        <div className="max-h-48 overflow-y-auto divide-y divide-slate-50 mt-1">
          {allVals.map((val) => (
            <label
              key={val}
              className="flex items-center gap-2 px-1.5 py-1 hover:bg-slate-100 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={selectedSet.has(val)}
                onChange={() => toggleVal(val)}
                className="accent-[#217346] cursor-pointer shrink-0"
              />
              <span className="truncate">{val}</span>
            </label>
          ))}
        </div>
      </div>
    );
  };

  // Render rekursif baris-baris Excel PivotTable
  const renderRowNodes = (nodes: ExcelPivotRowNode[]): React.ReactNode[] => {
    const out: React.ReactNode[] = [];
    const showRowLabelCol = pivotState.rows.length > 0;

    nodes.forEach((node) => {
      const hasChildren = node.children.length > 0;
      const isExpanded = !collapsedRowKeys.has(node.key);
      const isParentGroup = hasChildren;

      out.push(
        <tr
          key={node.key}
          className={`border-b border-slate-200 hover:bg-blue-50/40 ${
            isParentGroup ? "font-semibold bg-slate-50/60" : "bg-white"
          }`}
        >
          {showRowLabelCol && (
            <td
              className="px-3 py-1.5 border-r border-slate-200 whitespace-nowrap text-slate-900"
              style={{ paddingLeft: `${12 + node.level * 18}px` }}
            >
              <div className="flex items-center gap-1.5">
                {hasChildren && (
                  <button
                    type="button"
                    onClick={() => toggleExpandRow(node.key)}
                    className="w-3.5 h-3.5 border border-slate-400 bg-white hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer shrink-0"
                    title={isExpanded ? "Tutup rincian" : "Buka rincian"}
                  >
                    {isExpanded ? (
                      <Minus className="w-2.5 h-2.5" />
                    ) : (
                      <Plus className="w-2.5 h-2.5" />
                    )}
                  </button>
                )}
                <span>{node.label}</span>
              </div>
            </td>
          )}

          {pivotResult.colDefs.map((cd) => (
            <td
              key={cd.key}
              className={`px-3 py-1.5 text-right border-r border-slate-200 tabular-nums whitespace-nowrap ${
                cd.key.startsWith("__GRAND_COL__") ? "font-semibold bg-slate-50/50" : ""
              }`}
            >
              {formatExcelNumber(node.cells[cd.key], 2)}
            </td>
          ))}
        </tr>
      );

      if (hasChildren && isExpanded) {
        out.push(...renderRowNodes(node.children));
      }
    });

    return out;
  };

  const handleExportCSV = () => {
    if (pivotResult.isEmptyConfig) return;
    const hasRows = pivotState.rows.length > 0;
    const headers = [
      ...(hasRows ? ["Row Labels"] : []),
      ...pivotResult.colDefs.map((c) => c.label),
    ];

    const flatRows: (string | number | null)[][] = [];
    const collectNodes = (nodes: ExcelPivotRowNode[]) => {
      nodes.forEach((n) => {
        const prefix = n.level > 0 ? "  ".repeat(n.level) : "";
        flatRows.push([
          ...(hasRows ? [`${prefix}${n.label}`] : []),
          ...pivotResult.colDefs.map((cd) => n.cells[cd.key] ?? ""),
        ]);
        if (n.children.length > 0 && !collapsedRowKeys.has(n.key)) {
          collectNodes(n.children);
        }
      });
    };
    collectNodes(pivotResult.rowTree);

    if (hasRows) {
      flatRows.push([
        "Grand Total",
        ...pivotResult.colDefs.map((cd) => pivotResult.grandTotals[cd.key] ?? ""),
      ]);
    }

    downloadAsCSV(headers, flatRows, `PivotTable_${dataset.name.replace(/\s+/g, "_")}.csv`);
  };

  const handleExportFilteredCSV = () => {
    const filteredRows = applyExcelValueFilters(dataset.rows, pivotState.valueFilters);
    if (filteredRows.length === 0) return;

    const headers = dataset.columns;
    const flatRows = filteredRows.map((row) =>
      headers.map((col) => {
        const val = row[col];
        if (val === null || val === undefined) return "";
        if (typeof val === "number" || typeof val === "string") return val;
        return String(val);
      })
    );

    const activeEntries = Object.entries(pivotState.valueFilters).filter(([, vals]) =>
      Array.isArray(vals)
    );
    const filterSuffix =
      activeEntries.length === 1 && activeEntries[0][1].length === 1
        ? `_filter_${activeEntries[0][0]}-${activeEntries[0][1][0]}`
        : "_filtered";
    const safeBase = dataset.name.replace(/[^\w\-]+/g, "_");
    const safeSuffix = filterSuffix.replace(/[^\w\-]+/g, "_");
    downloadAsCSV(headers, flatRows, `${safeBase}${safeSuffix}.csv`);
  };

  return (
    <div className="space-y-4">
      {/* Top Ribbon Toolbar gaya Excel PivotTable Analyze / Insert */}
      <div className="border border-black bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-[4px_4px_0px_#000000]">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="font-mono-tech font-bold px-2.5 py-1 bg-[#D9E1F2] border border-slate-400 text-slate-900">
            DATASET: {dataset.name} ({dataset.rowCount.toLocaleString("id-ID")} baris)
          </span>

          <button
            type="button"
            onClick={() => setShowSourceTable((v) => !v)}
            className={`px-3 py-1.5 border border-black font-sans text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              showSourceTable ? "bg-[#217346] text-white" : "bg-white text-black hover:bg-slate-100"
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>{showSourceTable ? "Sembunyikan Tabel Sumber" : "Tampilkan Tabel Sumber"}</span>
          </button>

          <button
            type="button"
            onClick={onBackToStep1}
            className="px-3 py-1.5 border border-black bg-white hover:bg-[#EBEB00] font-sans text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Ganti Dataset</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasActiveFilter && (
            <button
              type="button"
              disabled={pivotResult.filteredRowCount === 0}
              onClick={handleExportFilteredCSV}
              title="Unduh seluruh baris data mentah yang lolos filter sebagai file CSV"
              className="px-3.5 py-1.5 bg-[#00D084] text-black border border-black hover:bg-black hover:text-[#EBEB00] disabled:opacity-45 disabled:hover:bg-[#00D084] disabled:hover:text-black disabled:cursor-not-allowed font-mono-tech text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor (.CSV)</span>
            </button>
          )}
          {!pivotResult.isEmptyConfig && (
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3.5 py-1.5 bg-[#00D084] text-black border border-black hover:bg-black hover:text-[#EBEB00] font-mono-tech text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{hasActiveFilter ? "Ekspor Pivot (.CSV)" : "Ekspor (.CSV)"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Split Workspace: Kiri Worksheet (Sumber + PivotTable + PivotChart), Kanan PivotTable Fields */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* AREA KERJA KIRI / UTAMA (9 Kolom di Desktop) */}
        <div className="xl:col-span-8 2xl:col-span-9 space-y-5 min-w-0">
          {/* Worksheet Container dengan Header Aksi tepat di atas Tabel (seragam dengan panel bawah) */}
          <div className="border border-black bg-white shadow-[4px_4px_0px_#000000]">
            <div className="bg-[#EFEFEF] border-b border-black p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-black text-white flex items-center justify-center shrink-0">
                  <Table2 className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="font-mono-tech text-xs font-bold text-black uppercase block">
                    AREA KERJA PIVOTTABLE
                  </span>
                  <span className="font-sans text-[11px] text-black/60 block">
                    Susun field di sebelah kanan, lalu tambahkan grafik atau narasi AI.
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={pivotResult.isEmptyConfig}
                  onClick={openAddChartModal}
                  title={
                    pivotResult.isEmptyConfig
                      ? "Susun minimal 1 field di PivotTable terlebih dahulu"
                      : "Tambahkan PivotChart baru dari PivotTable ini"
                  }
                  className="px-3.5 py-1.5 bg-[#003BFF] text-white border border-black hover:bg-black disabled:opacity-45 disabled:hover:bg-[#003BFF] disabled:cursor-not-allowed font-mono-tech text-xs font-bold flex items-center gap-1.5 shadow-[1px_1px_0px_#000000] cursor-pointer transition-colors"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Insert PivotChart</span>
                  {charts.length > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.5 bg-[#EBEB00] text-black text-[10px] leading-none border border-black">
                      {charts.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  disabled={pivotResult.isEmptyConfig || mainNarrative.loading}
                  onClick={() => handleGenerateMainNarrative(mainNarrative.lang)}
                  title={
                    pivotResult.isEmptyConfig
                      ? "Susun minimal 1 field di PivotTable terlebih dahulu"
                      : "Buat narasi AI utama dari PivotTable dan grafik yang aktif"
                  }
                  className="px-3.5 py-1.5 bg-[#EBEB00] text-black border border-black hover:bg-black hover:text-[#EBEB00] disabled:opacity-45 disabled:hover:bg-[#EBEB00] disabled:hover:text-black disabled:cursor-not-allowed font-mono-tech text-xs font-bold flex items-center gap-1.5 shadow-[1px_1px_0px_#000000] cursor-pointer transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {mainNarrative.loading
                      ? "Menyusun..."
                      : mainNarrative.open
                      ? "Narasi Tabel (Aktif)"
                      : "Narasi AI Tabel"}
                  </span>
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
            {/* Bar Report Filters (tampil jika ada field di kuadran Filters) */}
            {pivotState.filters.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                <div className="flex flex-wrap items-center gap-3">
                  {pivotState.filters.map((f) => {
                    const activeVals = pivotState.valueFilters[f];
                    const filterLabel = !activeVals
                      ? "(All)"
                      : activeVals.length === 0
                      ? "(None)"
                      : activeVals.length === 1
                      ? activeVals[0]
                      : `(Multiple Items · ${activeVals.length})`;

                    return (
                      <div key={f} className="relative flex items-center text-xs font-sans">
                        <span className="px-2.5 py-1 bg-[#D9E1F2] border border-slate-400 font-semibold text-slate-800">
                          {f}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenFilterPopup(openFilterPopup === `top_${f}` ? null : `top_${f}`)
                          }
                          className="px-2.5 py-1 bg-white border-y border-r border-slate-400 hover:bg-slate-50 flex items-center gap-2 min-w-[110px] justify-between cursor-pointer"
                        >
                          <span className="truncate">{filterLabel}</span>
                          <Filter className="w-3 h-3 text-slate-600 shrink-0" />
                        </button>

                        {openFilterPopup === `top_${f}` && renderFieldFilterPopover(f)}
                      </div>
                    );
                  })}
                </div>

                <span
                  className={`font-mono-tech text-[10px] font-bold px-2.5 py-1 border ${
                    hasActiveFilter
                      ? "bg-[#EBEB00] border-black text-black"
                      : "bg-slate-100 border-slate-300 text-slate-600"
                  }`}
                >
                  {hasActiveFilter
                    ? `FILTER AKTIF: ${pivotResult.filteredRowCount.toLocaleString("id-ID")} DARI ${dataset.rowCount.toLocaleString("id-ID")} BARIS COCOK`
                    : `SEMUA ${dataset.rowCount.toLocaleString("id-ID")} BARIS AKTIF`}
                </span>
              </div>
            )}

            {/* Layout Excel Side-by-Side: Tabel Sumber di Kiri + PivotTable di Kanan (Persis Gambar 2!) */}
            <div
              className={`grid grid-cols-1 ${
                showSourceTable ? "lg:grid-cols-12" : ""
              } gap-5 items-start`}
            >
              {/* Tabel Data Sumber (Opsional Tampil di Kiri seperti Kolom A-D di Gambar 2) */}
              {showSourceTable && (
                <div className="lg:col-span-5 border border-slate-300 bg-white overflow-hidden">
                  <div className="px-3 py-1.5 bg-slate-100 border-b border-slate-300 font-mono-tech text-[10px] font-bold text-slate-700 flex items-center justify-between gap-2">
                    <span className="truncate">
                      {hasActiveFilter
                        ? `DATA SUMBER (${pivotResult.filteredRowCount} / ${dataset.rowCount} LOLOS FILTER)`
                        : `DATA SUMBER (${dataset.rowCount} BARIS)`}
                    </span>
                    {hasActiveFilter ? (
                      <button
                        type="button"
                        disabled={pivotResult.filteredRowCount === 0}
                        onClick={handleExportFilteredCSV}
                        className="shrink-0 px-2 py-0.5 bg-[#00D084] text-black border border-black hover:bg-black hover:text-[#EBEB00] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Download className="w-3 h-3" />
                        <span>EKSPOR</span>
                      </button>
                    ) : (
                      <span className="text-slate-400 shrink-0">READ-ONLY</span>
                    )}
                  </div>
                  <div className="overflow-x-auto max-h-[380px]">
                    <table className="w-full border-collapse text-xs font-sans">
                      <thead className="sticky top-0 bg-[#D9E1F2] text-slate-900 border-b border-slate-400">
                        <tr>
                          {dataset.columns.map((col) => (
                            <th
                              key={col}
                              className="px-2.5 py-1.5 text-left font-bold border-r border-slate-300 whitespace-nowrap"
                            >
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {dataset.rows.slice(0, 100).map((row, rIdx) => {
                          const matchesFilter = activeFilteredRowsSet
                            ? activeFilteredRowsSet.has(row)
                            : true;
                          return (
                            <tr
                              key={rIdx}
                              className={
                                activeFilteredRowsSet
                                  ? matchesFilter
                                    ? "bg-emerald-50/50 text-slate-900 font-medium"
                                    : "opacity-35 bg-slate-50 text-slate-400"
                                  : "hover:bg-slate-50"
                              }
                            >
                              {dataset.columns.map((col) => {
                                const val = row[col];
                                const isNum = typeof val === "number";
                                return (
                                  <td
                                    key={col}
                                    className={`px-2.5 py-1 border-r border-slate-200 whitespace-nowrap ${
                                      isNum ? "text-right tabular-nums" : "text-left"
                                    }`}
                                  >
                                    {isNum ? formatExcelNumber(val, 2) : String(val ?? "")}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  {dataset.rowCount > 100 && (
                    <div className="px-3 py-1 bg-slate-50 border-t border-slate-200 text-[10px] text-slate-500">
                      Menampilkan 100 baris pertama di pratinjau sumber (semua {dataset.rowCount} baris tetap dihitung di PivotTable).
                    </div>
                  )}
                </div>
              )}

              {/* AREA PIVOT TABLE UTAMA */}
              <div className={showSourceTable ? "lg:col-span-7" : "w-full"}>
                {pivotResult.isEmptyConfig ? (
                  <div className="border-2 border-dashed border-[#8EA9DB] bg-[#F8FAFF] p-8 text-center space-y-2.5">
                    <div className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[#217346]">
                      PivotTable1
                    </div>
                    {pivotState.filters.length > 0 ? (
                      <>
                        <div className="font-sans text-sm font-bold text-slate-800">
                          Filter terpasang ({pivotResult.filteredRowCount.toLocaleString("id-ID")} dari {dataset.rowCount.toLocaleString("id-ID")} baris cocok)
                        </div>
                        <p className="font-sans text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                          <strong>Filters</strong> menyaring isi tabel Pivot. Sekarang centang minimal 1 kolom lain di panel <strong>PivotTable Fields</strong> (misalnya kolom teks ke <strong>Rows</strong> atau kolom angka <strong>Σ</strong> ke <strong>Values</strong>) agar angka yang sudah tersaring muncul di sini.
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="font-sans text-sm font-bold text-slate-800">
                          Untuk membuat laporan, centang kolom di daftar PivotTable Fields
                        </div>
                        <p className="font-sans text-xs text-slate-600 max-w-md mx-auto">
                          Centang kolom teks otomatis ke <strong>Rows</strong> dan kolom angka ke <strong>Values</strong>, atau tarik kolom ke <strong>Filters</strong>, <strong>Columns</strong>, <strong>Rows</strong>, dan <strong>Values</strong>.
                        </p>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="border border-slate-300 overflow-x-auto max-h-[460px]">
                    <table className="w-full border-collapse text-xs font-sans">
                      <thead className="sticky top-0 z-20">
                        {/* Baris Header Column Labels (jika ada field di kuadran Columns) */}
                        {pivotState.columns.length > 0 && (
                          <tr className="bg-[#D9E1F2] border-b border-slate-300 text-slate-900">
                            {pivotState.rows.length > 0 && (
                              <th className="px-3 py-1 border-r border-slate-300 text-left font-normal text-slate-500" />
                            )}
                            <th
                              colSpan={pivotResult.colDefs.length}
                              className="px-3 py-1.5 text-left font-bold relative"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenFilterPopup(
                                    openFilterPopup === "col_hdr" ? null : "col_hdr"
                                  )
                                }
                                className="inline-flex items-center gap-1.5 hover:underline cursor-pointer"
                              >
                                <span>Column Labels ({pivotState.columns.join(" / ")})</span>
                                <ChevronDown className="w-3.5 h-3.5 bg-white border border-slate-400 p-0.5" />
                              </button>
                              {openFilterPopup === "col_hdr" &&
                                renderFieldFilterPopover(pivotState.columns[0])}
                            </th>
                          </tr>
                        )}

                        {/* Baris Header Utama (Row Labels + Value Headers) */}
                        <tr className="bg-[#D9E1F2] border-b-2 border-[#8EA9DB] text-slate-900 font-bold">
                          {pivotState.rows.length > 0 && (
                            <th className="px-3 py-2 text-left border-r border-slate-300 min-w-[160px] relative">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenFilterPopup(
                                    openFilterPopup === "row_hdr" ? null : "row_hdr"
                                  )
                                }
                                className="inline-flex items-center gap-1.5 hover:underline cursor-pointer"
                              >
                                <span>Row Labels</span>
                                <ChevronDown className="w-3.5 h-3.5 bg-white border border-slate-400 p-0.5" />
                              </button>
                              {openFilterPopup === "row_hdr" &&
                                renderFieldFilterPopover(pivotState.rows[0])}
                            </th>
                          )}

                          {pivotResult.colDefs.map((cd) => (
                            <th
                              key={cd.key}
                              className="px-3 py-2 text-right border-r border-slate-300 whitespace-nowrap min-w-[110px]"
                            >
                              {cd.label}
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody>{renderRowNodes(pivotResult.rowTree)}</tbody>

                      {/* Grand Total Row (tampil bila ada Rows, persis Excel) */}
                      {pivotState.rows.length > 0 && (
                        <tfoot className="sticky bottom-0 z-10 bg-[#D9E1F2] border-t-2 border-[#8EA9DB] font-bold text-slate-900">
                          <tr>
                            <td className="px-3 py-2 border-r border-slate-300">Grand Total</td>
                            {pivotResult.colDefs.map((cd) => (
                              <td
                                key={cd.key}
                                className="px-3 py-2 text-right border-r border-slate-300 tabular-nums whitespace-nowrap"
                              >
                                {formatExcelNumber(pivotResult.grandTotals[cd.key], 2)}
                              </td>
                            ))}
                          </tr>
                        </tfoot>
                      )}
                    </table>
                  </div>
                )}
              </div>
            </div>
            </div>
          </div>

          {/* PANEL NARASI AI UTAMA (PIVOTTABLE + KONTEKS GRAFIK AKTIF) */}
          {!pivotResult.isEmptyConfig && mainNarrative.open && (
            <PivotNarrativePanel
              variant="main"
              title="Narasi AI PivotTable & Ringkasan"
              subtitle={
                charts.length > 0
                  ? `Membaca angka PivotTable beserta konteks ${charts.length} PivotChart aktif.`
                  : "Membaca angka ringkasan dan peringkat aktual dari PivotTable."
              }
              state={mainNarrativeDisplay}
              onChangeLang={(lng) => handleGenerateMainNarrative(lng)}
              onRegenerate={(lng) => handleGenerateMainNarrative(lng, true)}
              onClose={() => setMainNarrative((prev) => ({ ...prev, open: false }))}
            />
          )}

          {/* KANVAS SCROLLABLE DI BAWAH TABEL UNTUK MELETAKKAN & MENGGESER GRAFIK PIVOTCHART */}
          <div
            ref={canvasAreaRef}
            style={{ minHeight: canvasMinHeight }}
            className="relative border-2 border-dashed border-black/15 bg-white/45 p-3 overflow-visible"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 py-0.5 text-[10px] font-mono-tech text-black/45 select-none">
              <span>
                KANVAS GRAFIK · GESER &amp; LETAKKAN JENDELA PIVOTCHART DI AREA INI AGAR TIDAK MENIMPA PIVOTTABLE
              </span>
              {charts.length > 0 && !pivotResult.isEmptyConfig && (
                <span>{charts.length} GRAFIK AKTIF · BISA SCROLL KE BAWAH TERUS</span>
              )}
            </div>

            {!pivotResult.isEmptyConfig &&
              charts.map((chart, idx) => {
                const rawCn = chartNarratives[chart.id] || createEmptyNarrativeState("id");
                const cMeta = chartNarrativeMeta[chart.id];
                const chartSig = `${chart.subtype}:${chart.title}`;
                const isChartStale = Boolean(
                  cMeta &&
                    (rawCn.narrativeId || rawCn.narrativeEn) &&
                    (cMeta.tableSig !== pivotSignature || cMeta.chartSig !== chartSig)
                );
                const chartNarDisplay: PivotNarrativeState = {
                  ...rawCn,
                  stale: isChartStale,
                };
                const subtypeLabel = SUBTYPE_READABLE[chart.subtype] || chart.subtype;
                const orderIdx = windowOrder.indexOf(chart.id);
                const winZIndex = Math.min(74, 55 + (orderIdx === -1 ? idx : orderIdx));

                return (
                  <FloatingPivotChartWindow
                    key={chart.id}
                    chart={chart}
                    index={idx}
                    subtypeLabel={subtypeLabel}
                    chartData={chartData}
                    zIndex={winZIndex}
                    minimized={minimizedChartIds.has(chart.id)}
                    narrativeState={chartNarDisplay}
                    onFocus={() => bringChartToFront(chart.id)}
                    onToggleMinimize={() => toggleMinimizeChart(chart.id)}
                    onClose={() => handleRemoveChart(chart.id)}
                    onEditType={() => openEditChartModal(chart.id)}
                    onBottomChange={(bottomPx) =>
                      setChartBottoms((prev) =>
                        prev[chart.id] === bottomPx ? prev : { ...prev, [chart.id]: bottomPx }
                      )
                    }
                    onToggleNarrative={() => {
                      if (chartNarDisplay.open) {
                        setChartNarratives((prev) => ({
                          ...prev,
                          [chart.id]: { ...chartNarDisplay, open: false },
                        }));
                      } else {
                        handleGenerateChartNarrative(chart, idx, chartNarDisplay.lang);
                      }
                    }}
                    onChangeNarrativeLang={(lng) =>
                      handleGenerateChartNarrative(chart, idx, lng)
                    }
                    onRegenerateNarrative={(lng) =>
                      handleGenerateChartNarrative(chart, idx, lng, true)
                    }
                    onCloseNarrative={() =>
                      setChartNarratives((prev) => ({
                        ...prev,
                        [chart.id]: { ...chartNarDisplay, open: false },
                      }))
                    }
                  />
                );
              })}
          </div>
        </div>

        {/* PANEL KANAN: PIVOTTABLE FIELDS (4 KOLOM di Desktop, sticky) */}
        <div className="xl:col-span-4 2xl:col-span-3 xl:sticky xl:top-4">
          <PivotFieldsSidebar
            dataset={dataset}
            state={pivotState}
            onChangeState={onChangePivotState}
            onResetState={handleResetAllWorkspace}
          />
        </div>
      </div>

      {/* DOCK BAWAH UNTUK PIVOTCHART YANG DI-MINIMIZE */}
      {!pivotResult.isEmptyConfig &&
        charts.some((c) => minimizedChartIds.has(c.id)) && (
          <div className="fixed bottom-3 left-3 md:left-72 z-[76] max-w-[90vw] bg-black text-white border-2 border-black shadow-[4px_4px_0px_#003BFF] px-2.5 py-1.5 flex items-center gap-2 overflow-x-auto">
            <span className="font-mono-tech text-[10px] font-bold uppercase text-white/70 shrink-0">
              Grafik:
            </span>
            {charts.map((chart, idx) => {
              if (!minimizedChartIds.has(chart.id)) return null;
              const subtypeLabel = SUBTYPE_READABLE[chart.subtype] || chart.subtype;
              return (
                <div
                  key={chart.id}
                  className="flex items-center border border-black bg-[#EBEB00] text-black shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => toggleMinimizeChart(chart.id)}
                    className="px-2 py-1 font-mono-tech text-[11px] font-bold flex items-center gap-1.5 hover:bg-white cursor-pointer transition-colors"
                    title="Tampilkan kembali jendela grafik"
                  >
                    <BarChart3 className="w-3 h-3 text-[#003BFF]" />
                    <span>
                      #{idx + 1} · {subtypeLabel}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveChart(chart.id)}
                    className="px-1.5 py-1 border-l border-black hover:bg-[#FF2E2E] hover:text-white cursor-pointer transition-colors"
                    title="Tutup & hapus grafik"
                    aria-label="Tutup grafik"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

      {/* Modal Insert Chart persis Excel (Mode Tambah Baru atau Edit Tipe Chart Spesifik) */}
      <InsertChartModal
        open={insertChartOpen}
        mode={editingChartId ? "edit" : "add"}
        currentConfig={activeModalConfig}
        chartData={chartData}
        onClose={() => {
          setInsertChartOpen(false);
          setEditingChartId(null);
        }}
        onConfirm={handleConfirmChartModal}
      />
    </div>
  );
};
