import type { ColumnInfo } from "@/lib/types/analysis";

export type DatasetSourceType = "csv" | "excel" | "manual" | "image" | "sample";

export interface WorkspaceDataset {
  id: string;
  name: string;
  sourceType: DatasetSourceType;
  fileName?: string;
  sheetName?: string;
  createdAt: string;
  rowCount: number;
  colCount: number;
  columns: string[];
  columnInfo: ColumnInfo[];
  rows: Record<string, string | number>[];
}

export type PivotAggregation =
  | "sum"
  | "count"
  | "average"
  | "max"
  | "min"
  | "distinct";

export interface PivotValueField {
  id: string;
  field: string;
  aggregation: PivotAggregation;
}

export interface ExcelPivotState {
  filters: string[];
  columns: string[];
  rows: string[];
  values: PivotValueField[];
  valueFilters: Record<string, string[]>; // field -> nilai yang diizinkan (kosong/undefined = semua)
}

export interface ExcelPivotColumnDef {
  key: string; // gabungan colValues + valueFieldId
  colPath: string[];
  valueField: PivotValueField;
  label: string;
}

export interface ExcelPivotRowNode {
  key: string;
  label: string;
  level: number;
  field: string;
  path: string[];
  cells: Record<string, number | null>;
  children: ExcelPivotRowNode[];
  rowCount: number;
}

export interface ExcelPivotResult {
  colDefs: ExcelPivotColumnDef[];
  colPaths: string[][];
  rowTree: ExcelPivotRowNode[];
  grandTotals: Record<string, number | null>;
  filteredRowCount: number;
  isEmptyConfig: boolean;
}

export type PivotChartCategory =
  | "column"
  | "line"
  | "pie"
  | "bar"
  | "area"
  | "scatter"
  | "histogram"
  | "combo"
  | "treemap";

export type PivotChartSubtype =
  | "clustered_column"
  | "stacked_column"
  | "stacked_column_100"
  | "line"
  | "line_markers"
  | "stacked_line"
  | "pie"
  | "doughnut"
  | "clustered_bar"
  | "stacked_bar"
  | "stacked_bar_100"
  | "area"
  | "stacked_area"
  | "scatter"
  | "histogram"
  | "column_line"
  | "treemap";

export interface PivotChartConfig {
  id: string;
  visible: boolean;
  inserted?: boolean;
  category: PivotChartCategory;
  subtype: PivotChartSubtype;
  title: string;
}

export interface PivotChartSeries {
  name: string;
  values: number[];
}

export interface PivotChartData {
  categories: string[];
  series: PivotChartSeries[];
  numericValuesForHist: number[];
  xAxisLabel?: string;
  yAxisLabel?: string;
  valueFieldName?: string;
}

export type PivotNarrativeLang = "id" | "en";
export type PivotNarrativeMode = "table_and_charts" | "single_chart";

export interface PivotNarrativeState {
  open: boolean;
  lang: PivotNarrativeLang;
  loading: boolean;
  narrativeId: string | null;
  narrativeEn: string | null;
  provider: "ai" | "fallback" | "local" | null;
  error: string | null;
  stale: boolean;
}
