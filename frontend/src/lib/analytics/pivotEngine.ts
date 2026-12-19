import type {
  ExcelPivotColumnDef,
  ExcelPivotResult,
  ExcelPivotRowNode,
  ExcelPivotState,
  PivotAggregation,
  PivotChartConfig,
  PivotChartData,
  PivotChartSeries,
  PivotValueField,
} from "./types";

const MAX_COLUMN_COMBINATIONS = 40;

export function toNumeric(val: unknown): number | null {
  if (typeof val === "number") return isFinite(val) ? val : null;
  if (val === null || val === undefined || val === "") return null;
  const cleaned = String(val).trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return !isNaN(num) && isFinite(num) ? num : null;
}

export function formatExcelNumber(val: number | null | undefined, maxDec = 2): string {
  if (val === null || val === undefined || isNaN(val)) return "";
  if (Number.isInteger(val)) return val.toLocaleString("id-ID");
  return Number(val.toFixed(maxDec)).toLocaleString("id-ID", {
    maximumFractionDigits: maxDec,
  });
}

export function getDisplayCell(val: unknown): string {
  if (val === null || val === undefined || String(val).trim() === "") {
    return "(blank)";
  }
  return String(val);
}

export function valueFieldDisplayLabel(vf: PivotValueField): string {
  const prefixMap: Record<PivotAggregation, string> = {
    sum: "Sum of",
    count: "Count of",
    average: "Average of",
    max: "Max of",
    min: "Min of",
    distinct: "Distinct of",
  };
  return `${prefixMap[vf.aggregation]} ${vf.field}`;
}

let valueFieldSeq = 0;

/**
 * Membuat item ValueField baru dengan ID unik deterministik.
 */
export function createPivotValueField(
  field: string,
  aggregation: PivotAggregation
): PivotValueField {
  valueFieldSeq += 1;
  return {
    id: `vf_${field}_${valueFieldSeq}`,
    field,
    aggregation,
  };
}

export function getUniqueFieldValues(
  rows: Record<string, string | number>[],
  field: string,
  maxItems = 300
): string[] {
  const set = new Set<string>();
  rows.forEach((r) => set.add(getDisplayCell(r[field])));
  return Array.from(set)
    .sort((a, b) => a.localeCompare(b, "id", { numeric: true }))
    .slice(0, maxItems);
}

/**
 * Menerapkan seluruh Excel Value Filters (baik dari kuadran Filters maupun dropdown header Row/Column).
 */
export function applyExcelValueFilters(
  rows: Record<string, string | number>[],
  valueFilters: Record<string, string[]>
): Record<string, string | number>[] {
  const activeEntries = Object.entries(valueFilters).filter(
    ([, allowed]) => Array.isArray(allowed)
  );
  if (activeEntries.length === 0) return rows;

  return rows.filter((row) =>
    activeEntries.every(([field, allowed]) => allowed.includes(getDisplayCell(row[field])))
  );
}

export function computeSingleAggregate(
  bucketRows: Record<string, string | number>[],
  vf: PivotValueField
): number | null {
  if (bucketRows.length === 0) return null;

  if (vf.aggregation === "count") {
    const nonEmpty = bucketRows.filter(
      (r) => r[vf.field] !== undefined && r[vf.field] !== null && String(r[vf.field]).trim() !== ""
    ).length;
    return nonEmpty;
  }

  if (vf.aggregation === "distinct") {
    const s = new Set<string>();
    bucketRows.forEach((r) => {
      const v = r[vf.field];
      if (v !== undefined && v !== null && String(v).trim() !== "") {
        s.add(String(v));
      }
    });
    return s.size;
  }

  const nums: number[] = [];
  bucketRows.forEach((r) => {
    const n = toNumeric(r[vf.field]);
    if (n !== null) nums.push(n);
  });

  if (nums.length === 0) return null;

  switch (vf.aggregation) {
    case "sum":
      return nums.reduce((a, b) => a + b, 0);
    case "average":
      return nums.reduce((a, b) => a + b, 0) / nums.length;
    case "max":
      return Math.max(...nums);
    case "min":
      return Math.min(...nums);
    default:
      return null;
  }
}

/**
 * Menghitung keseluruhan struktur Excel PivotTable:
 * - Mendukung 0, 1, atau multi-level Rows (expand/collapse + subtotals).
 * - Mendukung 0, 1, atau multi-level Columns + multiple Values + Grand Totals.
 */
export function computeExcelPivot(
  sourceRows: Record<string, string | number>[],
  state: ExcelPivotState
): ExcelPivotResult {
  const filteredRows = applyExcelValueFilters(sourceRows, state.valueFilters);

  const isEmptyConfig =
    state.rows.length === 0 &&
    state.columns.length === 0 &&
    state.values.length === 0;

  if (isEmptyConfig) {
    return {
      colDefs: [],
      colPaths: [],
      rowTree: [],
      grandTotals: {},
      filteredRowCount: filteredRows.length,
      isEmptyConfig: true,
    };
  }

  // Pastikan ada minimal 1 value metric bila Rows/Columns diisi namun Values masih kosong
  const effectiveValues: PivotValueField[] =
    state.values.length > 0
      ? state.values
      : state.rows.length > 0
        ? [{ id: "auto_count", field: state.rows[0], aggregation: "count" }]
        : state.columns.length > 0
          ? [{ id: "auto_count", field: state.columns[0], aggregation: "count" }]
          : [];

  // 1. Bangun kombinasi Column paths
  let colPaths: string[][] = [];
  if (state.columns.length > 0) {
    const pathMap = new Map<string, string[]>();
    filteredRows.forEach((r) => {
      const path = state.columns.map((c) => getDisplayCell(r[c]));
      const key = path.join("\u0000");
      if (!pathMap.has(key)) pathMap.set(key, path);
    });
    colPaths = Array.from(pathMap.values())
      .sort((a, b) => {
        for (let i = 0; i < a.length; i++) {
          const cmp = a[i].localeCompare(b[i], "id", { numeric: true });
          if (cmp !== 0) return cmp;
        }
        return 0;
      })
      .slice(0, MAX_COLUMN_COMBINATIONS);
  }

  const colDefs: ExcelPivotColumnDef[] = [];
  if (colPaths.length > 0) {
    colPaths.forEach((cPath) => {
      effectiveValues.forEach((vf) => {
        const joinedPath = cPath.join(" / ");
        colDefs.push({
          key: `${cPath.join("\u0000")}__${vf.id}`,
          colPath: cPath,
          valueField: vf,
          label:
            effectiveValues.length > 1
              ? `${joinedPath} (${valueFieldDisplayLabel(vf)})`
              : joinedPath,
        });
      });
    });

    // Tambahkan kolom Grand Total per ValueField bila ada kolom Columns
    effectiveValues.forEach((vf) => {
      colDefs.push({
        key: `__GRAND_COL__${vf.id}`,
        colPath: ["Grand Total"],
        valueField: vf,
        label:
          effectiveValues.length > 1
            ? `Grand Total (${valueFieldDisplayLabel(vf)})`
            : "Grand Total",
      });
    });
  } else {
    effectiveValues.forEach((vf) => {
      colDefs.push({
        key: `__SINGLE__${vf.id}`,
        colPath: [],
        valueField: vf,
        label: valueFieldDisplayLabel(vf),
      });
    });
  }

  const computeRowCells = (bucket: Record<string, string | number>[]): Record<string, number | null> => {
    const cells: Record<string, number | null> = {};
    if (colPaths.length > 0) {
      colPaths.forEach((cPath) => {
        const pathMatched = bucket.filter((r) =>
          state.columns.every((cField, idx) => getDisplayCell(r[cField]) === cPath[idx])
        );
        effectiveValues.forEach((vf) => {
          cells[`${cPath.join("\u0000")}__${vf.id}`] = computeSingleAggregate(pathMatched, vf);
        });
      });
      effectiveValues.forEach((vf) => {
        cells[`__GRAND_COL__${vf.id}`] = computeSingleAggregate(bucket, vf);
      });
    } else {
      effectiveValues.forEach((vf) => {
        cells[`__SINGLE__${vf.id}`] = computeSingleAggregate(bucket, vf);
      });
    }
    return cells;
  };

  // 2. Bangun Row Tree rekursif (0, 1, 2, ... level)
  const buildTreeLevel = (
    bucket: Record<string, string | number>[],
    level: number,
    parentPath: string[]
  ): ExcelPivotRowNode[] => {
    if (level >= state.rows.length) return [];
    const field = state.rows[level];
    const groups = new Map<string, Record<string, string | number>[]>();

    bucket.forEach((r) => {
      const val = getDisplayCell(r[field]);
      const arr = groups.get(val) || [];
      arr.push(r);
      groups.set(val, arr);
    });

    return Array.from(groups.entries())
      .sort((a, b) => a[0].localeCompare(b[0], "id", { numeric: true }))
      .map(([label, subBucket]) => {
        const path = [...parentPath, label];
        return {
          key: path.join("\u0000"),
          label,
          level,
          field,
          path,
          cells: computeRowCells(subBucket),
          children: buildTreeLevel(subBucket, level + 1, path),
          rowCount: subBucket.length,
        };
      });
  };

  let rowTree: ExcelPivotRowNode[] = [];
  if (state.rows.length === 0) {
    // Kasus seperti Gambar 2: hanya Values dicentang (contoh Sum of Penjualan = 166,500,000)
    rowTree = [
      {
        key: "__TOTAL_ONLY__",
        label: "Total",
        level: 0,
        field: "",
        path: ["Total"],
        cells: computeRowCells(filteredRows),
        children: [],
        rowCount: filteredRows.length,
      },
    ];
  } else {
    rowTree = buildTreeLevel(filteredRows, 0, []);
  }

  const grandTotals = computeRowCells(filteredRows);

  return {
    colDefs,
    colPaths,
    rowTree,
    grandTotals,
    filteredRowCount: filteredRows.length,
    isEmptyConfig: false,
  };
}

/**
 * Mengambil data kategori & seri langsung dari hasil PivotTable untuk PivotChart & Preview Insert Chart.
 */
export function extractPivotChartData(
  pivot: ExcelPivotResult,
  sourceRows: Record<string, string | number>[],
  state: ExcelPivotState
): PivotChartData {
  if (pivot.isEmptyConfig || pivot.colDefs.length === 0) {
    return { categories: [], series: [], numericValuesForHist: [] };
  }

  const categories = pivot.rowTree.map((node) => node.label);

  // Kecualikan kolom Grand Total dari seri grafik bila ada pecahan Columns (persis PivotChart Excel!)
  const plotColDefs =
    pivot.colPaths.length > 0
      ? pivot.colDefs.filter((cd) => !cd.key.startsWith("__GRAND_COL__"))
      : pivot.colDefs;

  const series: PivotChartSeries[] = plotColDefs.slice(0, 12).map((cd) => ({
    name: cd.label,
    values: pivot.rowTree.map((node) => {
      const v = node.cells[cd.key];
      return v !== null && v !== undefined && isFinite(v) ? v : 0;
    }),
  }));

  // Siapkan angka mentah untuk grafik Histogram jika user memilih tipe Histogram
  const filteredRows = applyExcelValueFilters(sourceRows, state.valueFilters);
  const firstValField = state.values[0]?.field;
  const numericValuesForHist: number[] = [];

  if (firstValField) {
    filteredRows.forEach((r) => {
      const n = toNumeric(r[firstValField]);
      if (n !== null) numericValuesForHist.push(n);
    });
  }
  if (numericValuesForHist.length === 0 && series[0]) {
    numericValuesForHist.push(...series[0].values);
  }

  const xAxisLabel =
    state.rows.length > 0
      ? state.rows.join(" / ")
      : state.columns.length > 0
      ? state.columns.join(" / ")
      : "Kategori";

  const yAxisLabel =
    state.values.length > 0
      ? state.values.map(valueFieldDisplayLabel).join(" & ")
      : "Jumlah (Count)";

  return {
    categories,
    series,
    numericValuesForHist,
    xAxisLabel,
    yAxisLabel,
    valueFieldName: firstValField || (state.rows[0] ?? "Nilai"),
  };
}

/**
 * Membuat PivotState awal yang kosong persis seperti Microsoft Excel saat Insert -> PivotTable.
 * Semua checkbox awalnya belum dicentang hingga user memilih atau menarik field ke area kuadran.
 */
export function createInitialExcelPivotState(): ExcelPivotState {
  return {
    filters: [],
    columns: [],
    rows: [],
    values: [],
    valueFilters: {},
  };
}

let chartIdSeq = 0;

/**
 * Factory deterministik untuk membuat instance PivotChart baru ketika user Insert PivotChart.
 */
export function createPivotChartConfig(
  config: Omit<PivotChartConfig, "id"> & { id?: string }
): PivotChartConfig {
  chartIdSeq += 1;
  return {
    id: config.id || `pchart_${chartIdSeq}`,
    visible: config.visible,
    inserted: config.inserted,
    category: config.category,
    subtype: config.subtype,
    title: config.title,
  };
}

export function downloadAsCSV(
  headers: string[],
  rows: (string | number | null | undefined)[][],
  fileName: string
): void {
  const escapeCell = (val: string | number | null | undefined): string => {
    const s = val === null || val === undefined ? "" : String(val);
    if (/[",\n\r;]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const lines = [
    headers.map(escapeCell).join(","),
    ...rows.map((r) => r.map(escapeCell).join(",")),
  ];

  const bom = "\uFEFF";
  const blob = new Blob([bom + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName.endsWith(".csv") ? fileName : `${fileName}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
