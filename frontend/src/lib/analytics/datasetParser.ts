import { analyzeColumns } from "@/lib/api/fileParser";
import { api } from "@/lib/api/analysesApi";
import type { DatasetSourceType, WorkspaceDataset } from "./types";

const MAX_SPREADSHEET_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_ROWS_PER_DATASET = 15000;

export function generateDatasetId(): string {
  return `ds_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeCellValue(raw: string | number | boolean | null | undefined): string | number {
  if (raw === null || raw === undefined) return "";
  if (typeof raw === "number") return isFinite(raw) ? raw : "";
  if (typeof raw === "boolean") return raw ? "TRUE" : "FALSE";

  const trimmed = String(raw).trim();
  if (trimmed === "") return "";
  if (/[a-zA-Z]/.test(trimmed)) return trimmed;
  if (/^\d{1,4}[-/]\d{1,2}[-/]\d{1,4}/.test(trimmed)) return trimmed;

  const normalizedNum =
    trimmed.includes(",") && !trimmed.includes(".")
      ? trimmed.replace(",", ".")
      : trimmed;

  const num = Number(normalizedNum);
  if (!isNaN(num) && isFinite(num)) {
    return num;
  }
  return trimmed;
}

export function parseDelimitedText(
  rawText: string
): { headers: string[]; rows: Record<string, string | number>[] } {
  const lines = rawText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .filter((l) => l.trim().length > 0);

  if (lines.length < 2) {
    throw new Error("Data minimal harus memiliki 1 baris judul kolom dan 1 baris data.");
  }

  const firstLine = lines[0];
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const semicolonCount = (firstLine.match(/;/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;

  let delimiter = ",";
  if (tabCount >= semicolonCount && tabCount >= commaCount && tabCount > 0) {
    delimiter = "\t";
  } else if (semicolonCount > commaCount) {
    delimiter = ";";
  }

  const parseLine = (line: string): string[] => {
    if (delimiter === "\t") {
      return line.split("\t").map((cell) => cell.trim());
    }
    const result: string[] = [];
    let cur = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === delimiter && !inQuotes) {
        result.push(cur.trim());
        cur = "";
      } else {
        cur += char;
      }
    }
    result.push(cur.trim());
    return result;
  };

  const rawHeaders = parseLine(lines[0]);
  const seenHeaders = new Map<string, number>();
  const headers = rawHeaders.map((h, i) => {
    const base = (h || `Kolom_${i + 1}`).trim();
    const count = seenHeaders.get(base) || 0;
    seenHeaders.set(base, count + 1);
    return count === 0 ? base : `${base}_${count + 1}`;
  });

  const rows: Record<string, string | number>[] = [];
  for (let r = 1; r < lines.length; r++) {
    const values = parseLine(lines[r]);
    if (values.every((v) => v === "")) continue;
    const rowObj: Record<string, string | number> = {};
    headers.forEach((h, idx) => {
      rowObj[h] = normalizeCellValue(values[idx] ?? "");
    });
    rows.push(rowObj);
  }

  if (rows.length === 0) {
    throw new Error("Tidak ditemukan baris data yang valid setelah judul kolom.");
  }

  if (rows.length > MAX_ROWS_PER_DATASET) {
    throw new Error(
      `Jumlah baris (${rows.length}) melebihi batas maksimal ${MAX_ROWS_PER_DATASET.toLocaleString("id-ID")} baris.`
    );
  }

  return { headers, rows };
}

export function buildWorkspaceDataset(params: {
  name: string;
  sourceType: DatasetSourceType;
  headers: string[];
  rows: Record<string, string | number>[];
  fileName?: string;
  sheetName?: string;
}): WorkspaceDataset {
  const { name, sourceType, headers, rows, fileName, sheetName } = params;
  const cleanHeaders = headers.filter((h) => h.trim().length > 0);
  const columnInfo = analyzeColumns(cleanHeaders, rows);

  return {
    id: generateDatasetId(),
    name: name.trim() || "Dataset Tanpa Nama",
    sourceType,
    fileName,
    sheetName,
    createdAt: new Date().toISOString(),
    rowCount: rows.length,
    colCount: cleanHeaders.length,
    columns: cleanHeaders,
    columnInfo,
    rows,
  };
}

function excelColRefToIndex(ref: string): number {
  const match = /^([A-Z]+)\d+$/i.exec(ref.trim());
  if (!match) return -1;
  const letters = match[1].toUpperCase();
  let col = 0;
  for (let i = 0; i < letters.length; i++) {
    col = col * 26 + (letters.charCodeAt(i) - 64);
  }
  return col - 1;
}

async function extractZipXmlEntries(buffer: ArrayBuffer): Promise<Record<string, string>> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const entries: Record<string, string> = {};

  const wantsFile = (name: string): boolean => {
    const lower = name.toLowerCase();
    return (
      lower === "xl/workbook.xml" ||
      lower === "xl/_rels/workbook.xml.rels" ||
      lower === "xl/sharedstrings.xml" ||
      (lower.startsWith("xl/worksheets/") && lower.endsWith(".xml"))
    );
  };

  const decodeEntry = async (
    compressionMethod: number,
    compressedData: Uint8Array
  ): Promise<string | null> => {
    if (compressionMethod === 0) {
      return new TextDecoder("utf-8").decode(compressedData);
    }
    if (compressionMethod === 8 && typeof DecompressionStream !== "undefined") {
      try {
        const ds = new DecompressionStream("deflate-raw");
        const writer = ds.writable.getWriter();
        writer.write(compressedData as unknown as BufferSource);
        writer.close();
        const res = new Response(ds.readable);
        return await res.text();
      } catch {
        return null;
      }
    }
    return null;
  };

  let eocdOffset = -1;
  const minSearch = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minSearch; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset !== -1) {
    const cdSize = view.getUint32(eocdOffset + 12, true);
    const cdOffset = view.getUint32(eocdOffset + 16, true);
    let ptr = cdOffset;
    const cdEnd = cdOffset + cdSize;

    while (ptr < cdEnd && ptr + 46 <= bytes.length) {
      if (view.getUint32(ptr, true) !== 0x02014b50) break;

      const compressionMethod = view.getUint16(ptr + 10, true);
      const compressedSize = view.getUint32(ptr + 20, true);
      const fileNameLen = view.getUint16(ptr + 28, true);
      const extraLen = view.getUint16(ptr + 30, true);
      const commentLen = view.getUint16(ptr + 32, true);
      const localHeaderOffset = view.getUint32(ptr + 42, true);

      const nameBytes = bytes.subarray(ptr + 46, ptr + 46 + fileNameLen);
      const fileName = new TextDecoder("utf-8").decode(nameBytes);

      if (wantsFile(fileName) && localHeaderOffset + 30 <= bytes.length) {
        const lfNameLen = view.getUint16(localHeaderOffset + 26, true);
        const lfExtraLen = view.getUint16(localHeaderOffset + 28, true);
        const dataStart = localHeaderOffset + 30 + lfNameLen + lfExtraLen;
        const dataEnd = Math.min(bytes.length, dataStart + compressedSize);
        const xml = await decodeEntry(compressionMethod, bytes.subarray(dataStart, dataEnd));
        if (xml !== null) {
          entries[fileName.toLowerCase()] = xml;
        }
      }

      ptr += 46 + fileNameLen + extraLen + commentLen;
    }
  }

  if (Object.keys(entries).length === 0) {
    let offset = 0;
    while (offset < bytes.length - 30) {
      if (view.getUint32(offset, true) !== 0x04034b50) break;
      const compressionMethod = view.getUint16(offset + 8, true);
      const compressedSize = view.getUint32(offset + 18, true);
      const fileNameLen = view.getUint16(offset + 26, true);
      const extraLen = view.getUint16(offset + 28, true);
      const fileName = new TextDecoder().decode(
        bytes.subarray(offset + 30, offset + 30 + fileNameLen)
      );
      const dataStart = offset + 30 + fileNameLen + extraLen;
      const dataEnd = dataStart + compressedSize;
      if (compressedSize === 0) break;
      if (wantsFile(fileName)) {
        const xml = await decodeEntry(compressionMethod, bytes.subarray(dataStart, dataEnd));
        if (xml !== null) entries[fileName.toLowerCase()] = xml;
      }
      offset = dataEnd;
    }
  }

  return entries;
}

export interface ParsedSheetResult {
  sheetName: string;
  headers: string[];
  rows: Record<string, string | number>[];
}

export async function parseXLSXSheets(buffer: ArrayBuffer): Promise<ParsedSheetResult[]> {
  const entries = await extractZipXmlEntries(buffer);
  const sharedStringsXml = entries["xl/sharedstrings.xml"] || "";

  const sharedStrings: string[] = [];
  if (sharedStringsXml) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(sharedStringsXml, "application/xml");
    doc.querySelectorAll("si").forEach((si) => {
      let txt = "";
      si.querySelectorAll("t").forEach((t) => {
        txt += t.textContent || "";
      });
      sharedStrings.push(txt);
    });
  }

  const sheetTargets: { name: string; path: string }[] = [];
  const relMap = new Map<string, string>();

  if (entries["xl/_rels/workbook.xml.rels"]) {
    const parser = new DOMParser();
    const relDoc = parser.parseFromString(
      entries["xl/_rels/workbook.xml.rels"],
      "application/xml"
    );
    relDoc.querySelectorAll("Relationship").forEach((rel) => {
      const id = rel.getAttribute("Id") || "";
      const target = (rel.getAttribute("Target") || "").replace(/^\//, "");
      if (id && target) {
        const fullPath = target.startsWith("xl/")
          ? target.toLowerCase()
          : `xl/${target}`.toLowerCase();
        relMap.set(id, fullPath);
      }
    });
  }

  if (entries["xl/workbook.xml"]) {
    const parser = new DOMParser();
    const wbDoc = parser.parseFromString(entries["xl/workbook.xml"], "application/xml");
    wbDoc.querySelectorAll("sheet").forEach((sh, i) => {
      const name = sh.getAttribute("name") || `Sheet ${i + 1}`;
      const rId =
        sh.getAttribute("r:id") ||
        sh.getAttributeNS(
          "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
          "id"
        ) ||
        "";
      const mapped = relMap.get(rId);
      if (mapped && entries[mapped]) {
        sheetTargets.push({ name, path: mapped });
      }
    });
  }

  if (sheetTargets.length === 0) {
    Object.keys(entries)
      .filter((k) => k.startsWith("xl/worksheets/") && k.endsWith(".xml"))
      .sort()
      .forEach((path, idx) => {
        sheetTargets.push({ name: `Sheet ${idx + 1}`, path });
      });
  }

  if (sheetTargets.length === 0) {
    throw new Error("Tidak ditemukan worksheet pada berkas Excel (.xlsx).");
  }

  const results: ParsedSheetResult[] = [];
  const parser = new DOMParser();

  for (const sheet of sheetTargets) {
    const xml = entries[sheet.path];
    if (!xml) continue;
    const doc = parser.parseFromString(xml, "application/xml");
    const rowNodes = doc.querySelectorAll("row");
    const matrix: (string | number)[][] = [];
    let maxCol = 0;

    rowNodes.forEach((rowNode) => {
      const rowCells: (string | number)[] = [];
      let fallbackColIdx = 0;

      rowNode.querySelectorAll("c").forEach((c) => {
        const ref = c.getAttribute("r");
        let colIdx = ref ? excelColRefToIndex(ref) : -1;
        if (colIdx < 0) colIdx = fallbackColIdx;
        fallbackColIdx = colIdx + 1;

        while (rowCells.length <= colIdx) rowCells.push("");

        const type = c.getAttribute("t");
        if (type === "inlineStr") {
          let txt = "";
          c.querySelectorAll("is t").forEach((tNode) => {
            txt += tNode.textContent || "";
          });
          rowCells[colIdx] = txt.trim();
        } else {
          const vNode = c.querySelector("v");
          const rawVal = vNode ? vNode.textContent || "" : "";
          if (type === "s") {
            const idx = parseInt(rawVal, 10);
            rowCells[colIdx] = (sharedStrings[idx] ?? "").trim();
          } else if (type === "b") {
            rowCells[colIdx] = rawVal === "1" ? "TRUE" : "FALSE";
          } else if (type === "str" || type === "e") {
            rowCells[colIdx] = rawVal.trim();
          } else {
            rowCells[colIdx] = normalizeCellValue(rawVal);
          }
        }

        if (colIdx + 1 > maxCol) maxCol = colIdx + 1;
      });

      if (rowCells.some((cell) => cell !== "")) {
        matrix.push(rowCells);
      }
    });

    if (matrix.length < 2) continue;

    const rawHeaders = matrix[0];
    const seen = new Map<string, number>();
    const headers: string[] = [];
    for (let c = 0; c < Math.max(maxCol, rawHeaders.length); c++) {
      const base = String(rawHeaders[c] ?? "").trim() || `Kolom_${c + 1}`;
      const cnt = seen.get(base) || 0;
      seen.set(base, cnt + 1);
      headers.push(cnt === 0 ? base : `${base}_${cnt + 1}`);
    }

    const rows: Record<string, string | number>[] = [];
    for (let r = 1; r < matrix.length; r++) {
      const matRow = matrix[r];
      const obj: Record<string, string | number> = {};
      let hasNonEmpty = false;
      headers.forEach((h, cIdx) => {
        const val = matRow[cIdx] !== undefined ? matRow[cIdx] : "";
        if (val !== "") hasNonEmpty = true;
        obj[h] = val;
      });
      if (hasNonEmpty) rows.push(obj);
    }

    if (rows.length > 0) {
      results.push({
        sheetName: sheet.name,
        headers,
        rows: rows.slice(0, MAX_ROWS_PER_DATASET),
      });
    }
  }

  if (results.length === 0) {
    throw new Error("Sheet Excel tidak berisi baris judul kolom dan data yang valid.");
  }

  return results;
}

function tryParseHtmlTableAsRows(
  text: string
): { headers: string[]; rows: Record<string, string | number>[] } | null {
  if (!/<table[\s>]/i.test(text)) return null;
  const parser = new DOMParser();
  const doc = parser.parseFromString(text, "text/html");
  const trs = Array.from(doc.querySelectorAll("table tr"));
  if (trs.length < 2) return null;

  const extractRowCells = (tr: Element): string[] =>
    Array.from(tr.querySelectorAll("th, td")).map((cell) => (cell.textContent || "").trim());

  const rawHeaders = extractRowCells(trs[0]);
  if (rawHeaders.length === 0) return null;

  const seen = new Map<string, number>();
  const headers = rawHeaders.map((h, i) => {
    const base = h || `Kolom_${i + 1}`;
    const cnt = seen.get(base) || 0;
    seen.set(base, cnt + 1);
    return cnt === 0 ? base : `${base}_${cnt + 1}`;
  });

  const rows: Record<string, string | number>[] = [];
  for (let i = 1; i < trs.length; i++) {
    const cells = extractRowCells(trs[i]);
    if (cells.every((c) => c === "")) continue;
    const obj: Record<string, string | number> = {};
    headers.forEach((h, idx) => {
      obj[h] = normalizeCellValue(cells[idx] ?? "");
    });
    rows.push(obj);
  }

  return rows.length > 0 ? { headers, rows } : null;
}

/**
 * Mengurai 1 berkas (CSV, TSV, XLSX, JSON, atau Gambar AI Vision) menjadi daftar sheet/dataset.
 */
export async function parseSingleFileCandidates(file: File): Promise<WorkspaceDataset[]> {
  if (file.size > MAX_SPREADSHEET_BYTES) {
    throw new Error(
      `Ukuran file "${file.name}" (${(file.size / (1024 * 1024)).toFixed(2)} MB) melebihi batas 10 MB.`
    );
  }

  const lower = file.name.toLowerCase();
  const baseName = file.name.replace(/\.[^/.]+$/, "");

  const isImage =
    lower.endsWith(".png") ||
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".webp") ||
    file.type.startsWith("image/");

  if (isImage) {
    const summary = await api.extractImage(file);
    const rows = (summary.data_mentah || []).map((r) => {
      const cleaned: Record<string, string | number> = {};
      summary.kolom.forEach((k) => {
        cleaned[k] = normalizeCellValue(r[k]);
      });
      return cleaned;
    });
    if (rows.length === 0) {
      throw new Error(`Tidak ditemukan tabel terbaca di gambar "${file.name}".`);
    }
    return [
      buildWorkspaceDataset({
        name: summary.nama_dataset || baseName,
        sourceType: "image",
        headers: summary.kolom,
        rows,
        fileName: file.name,
      }),
    ];
  }

  if (lower.endsWith(".csv") || lower.endsWith(".tsv") || lower.endsWith(".txt")) {
    const text = await file.text();
    const { headers, rows } = parseDelimitedText(text);
    return [
      buildWorkspaceDataset({
        name: baseName,
        sourceType: "csv",
        headers,
        rows,
        fileName: file.name,
      }),
    ];
  }

  if (lower.endsWith(".json")) {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const arr: unknown[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.data)
      ? parsed.data
      : Array.isArray(parsed?.rows)
      ? parsed.rows
      : [];
    if (!arr.length || typeof arr[0] !== "object" || arr[0] === null) {
      throw new Error(`File JSON "${file.name}" harus berisi daftar baris objek.`);
    }
    const headers = Object.keys(arr[0] as Record<string, unknown>);
    const rows = arr.slice(0, MAX_ROWS_PER_DATASET).map((item) => {
      const rec = item as Record<string, unknown>;
      const rowObj: Record<string, string | number> = {};
      headers.forEach((h) => {
        rowObj[h] = normalizeCellValue(rec[h] as string | number);
      });
      return rowObj;
    });
    return [
      buildWorkspaceDataset({
        name: baseName,
        sourceType: "csv",
        headers,
        rows,
        fileName: file.name,
      }),
    ];
  }

  if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
    const buffer = await file.arrayBuffer();
    const sig = new Uint8Array(buffer.slice(0, 4));
    const isZip = sig[0] === 0x50 && sig[1] === 0x4b;

    if (isZip) {
      const sheets = await parseXLSXSheets(buffer);
      return sheets.map((sh) =>
        buildWorkspaceDataset({
          name: sheets.length > 1 ? `${baseName} - ${sh.sheetName}` : baseName,
          sourceType: "excel",
          headers: sh.headers,
          rows: sh.rows,
          fileName: file.name,
          sheetName: sh.sheetName,
        })
      );
    }

    const textAttempt = new TextDecoder("utf-8").decode(buffer);
    const htmlParsed = tryParseHtmlTableAsRows(textAttempt);
    if (htmlParsed) {
      return [
        buildWorkspaceDataset({
          name: baseName,
          sourceType: "excel",
          headers: htmlParsed.headers,
          rows: htmlParsed.rows,
          fileName: file.name,
        }),
      ];
    }

    throw new Error(
      `Berkas "${file.name}" memakai format biner .xls lawas. Simpan ulang di Excel sebagai .XLSX atau .CSV.`
    );
  }

  throw new Error(
    `Format berkas "${file.name}" tidak didukung. Gunakan .XLSX, .CSV, .TSV, atau Gambar (.PNG/.JPG/.WEBP).`
  );
}

export function parseManualGridIntoDataset(
  datasetName: string,
  headers: string[],
  gridRows: string[][]
): WorkspaceDataset {
  const cleanHeaders = headers.map((h, i) => h.trim() || `Kolom_${i + 1}`);
  const rows: Record<string, string | number>[] = [];

  gridRows.forEach((line) => {
    if (line.every((cell) => cell.trim() === "")) return;
    const obj: Record<string, string | number> = {};
    cleanHeaders.forEach((h, idx) => {
      obj[h] = normalizeCellValue(line[idx] ?? "");
    });
    rows.push(obj);
  });

  if (rows.length === 0) {
    throw new Error("Minimal isi 1 baris data pada tabel manual.");
  }

  return buildWorkspaceDataset({
    name: datasetName.trim() || "Tabel Manual",
    sourceType: "manual",
    headers: cleanHeaders,
    rows,
  });
}
