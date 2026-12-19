import { buildWorkspaceDataset } from "./datasetParser";
import type { ExcelPivotState, PivotChartConfig, WorkspaceDataset } from "./types";

const DB_NAME = "stats_story_excel_pivot_db";
const DB_VERSION = 1;
const STORE_NAME = "single_dataset_by_scope";

function getPivotStateKey(userScope: string): string {
  return `stats_story_excel_pivot_state_${userScope}`;
}

function getFallbackDatasetKey(userScope: string): string {
  return `stats_story_excel_dataset_fallback_${userScope}`;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB tidak tersedia"));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Gagal membuka IndexedDB"));
  });
}

export async function loadSingleDataset(userScope: string): Promise<WorkspaceDataset | null> {
  try {
    const db = await openDB();
    return await new Promise<WorkspaceDataset | null>((resolve) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(userScope);
      req.onsuccess = () => resolve((req.result as WorkspaceDataset) || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(getFallbackDatasetKey(userScope));
      return raw ? (JSON.parse(raw) as WorkspaceDataset) : null;
    } catch {
      return null;
    }
  }
}

export async function saveSingleDataset(
  userScope: string,
  dataset: WorkspaceDataset | null
): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      if (dataset) {
        store.put(dataset, userScope);
      } else {
        store.delete(userScope);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    if (typeof window === "undefined") return;
    try {
      if (dataset) {
        window.localStorage.setItem(getFallbackDatasetKey(userScope), JSON.stringify(dataset));
      } else {
        window.localStorage.removeItem(getFallbackDatasetKey(userScope));
      }
    } catch {
      /* abaikan bila kuota penuh */
    }
  }
}

export interface PersistedExcelWorkspace {
  pivotState: ExcelPivotState;
  chartConfig: PivotChartConfig;
  step?: 1 | 2;
}

export function loadSavedPivotWorkspace(userScope: string): PersistedExcelWorkspace | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(getPivotStateKey(userScope));
    return raw ? (JSON.parse(raw) as PersistedExcelWorkspace) : null;
  } catch {
    return null;
  }
}

export function savePivotWorkspace(
  userScope: string,
  payload: PersistedExcelWorkspace
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(getPivotStateKey(userScope), JSON.stringify(payload));
  } catch {
    /* abaikan */
  }
}

/**
 * 1 dataset contoh universal untuk langsung mencoba PivotTable gaya Excel.
 */
export function buildUniversalSampleDataset(): WorkspaceDataset {
  const rows: Record<string, string | number>[] = [
    { Bulan: "Jan", Produk: "Produk A", Area: "Jakarta", Penjualan: 12000000 },
    { Bulan: "Feb", Produk: "Produk B", Area: "Jakarta", Penjualan: 11000000 },
    { Bulan: "Feb", Produk: "Produk C", Area: "Bandung", Penjualan: 15000000 },
    { Bulan: "Jan", Produk: "Produk A", Area: "Surabaya", Penjualan: 13000000 },
    { Bulan: "Mar", Produk: "Produk B", Area: "Surabaya", Penjualan: 14000000 },
    { Bulan: "Mar", Produk: "Produk C", Area: "Jakarta", Penjualan: 17000000 },
    { Bulan: "Feb", Produk: "Produk A", Area: "Bandung", Penjualan: 20000000 },
    { Bulan: "Jan", Produk: "Produk B", Area: "Surabaya", Penjualan: 13000000 },
    { Bulan: "Mar", Produk: "Produk C", Area: "Surabaya", Penjualan: 14000000 },
    { Bulan: "Feb", Produk: "Produk A", Area: "Surabaya", Penjualan: 17000000 },
    { Bulan: "Mar", Produk: "Produk B", Area: "Jakarta", Penjualan: 9000000 },
    { Bulan: "Mar", Produk: "Produk C", Area: "Bandung", Penjualan: 11500000 },
  ];

  return buildWorkspaceDataset({
    name: "Contoh Data Penjualan",
    sourceType: "sample",
    headers: ["Bulan", "Produk", "Area", "Penjualan"],
    rows,
  });
}
