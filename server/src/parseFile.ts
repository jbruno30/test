import ExcelJS from "exceljs";
import type { ParsedRfqLine } from "./types.js";

const SKU_HEADERS = ["sku", "part number", "part#", "part #", "item number", "item#", "product code"];
const DESC_HEADERS = ["description", "product", "item", "item description", "product description", "name"];
const QTY_HEADERS = ["qty", "quantity", "qty.", "amount", "units"];

function cellToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") {
    if ("text" in value && typeof value.text === "string") return value.text;
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText.map((r) => r.text).join("");
    }
    if ("result" in value) return String((value as { result: unknown }).result ?? "");
    return "";
  }
  return String(value);
}

function findColumn(headerRow: string[], candidates: string[]): number {
  const normalized = headerRow.map((h) => h.trim().toLowerCase());
  for (const candidate of candidates) {
    const idx = normalized.indexOf(candidate);
    if (idx !== -1) return idx;
  }
  return -1;
}

function rowsFromMatrix(rows: string[][]): ParsedRfqLine[] {
  if (rows.length === 0) return [];

  const headerRow = rows[0];
  let skuCol = findColumn(headerRow, SKU_HEADERS);
  let descCol = findColumn(headerRow, DESC_HEADERS);
  let qtyCol = findColumn(headerRow, QTY_HEADERS);

  const hasHeaderRow = skuCol !== -1 || descCol !== -1 || qtyCol !== -1;
  const dataRows = hasHeaderRow ? rows.slice(1) : rows;

  if (!hasHeaderRow) {
    descCol = 0;
    qtyCol = rows[0].length > 1 ? 1 : -1;
    skuCol = -1;
  }

  const results: ParsedRfqLine[] = [];
  dataRows.forEach((row, i) => {
    const description = descCol !== -1 ? (row[descCol] ?? "").trim() : "";
    if (!description) return;

    const rawSku = skuCol !== -1 && (row[skuCol] ?? "").trim() !== "" ? row[skuCol].trim() : null;

    const qtyRaw = qtyCol !== -1 ? row[qtyCol] : undefined;
    const parsedQty = qtyRaw !== undefined ? Number(qtyRaw) : NaN;
    const quantity = Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 1;

    results.push({ lineNumber: i + 1, text: description, quantity, rawSku });
  });

  return results;
}

function parseCsv(text: string): string[][] {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "")
    .map((line) => {
      const cells: string[] = [];
      let current = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQuotes && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (ch === "," && !inQuotes) {
          cells.push(current);
          current = "";
        } else {
          current += ch;
        }
      }
      cells.push(current);
      return cells.map((c) => c.trim());
    });
}

export async function parseRfqFile(buffer: Buffer, filename: string): Promise<ParsedRfqLine[]> {
  if (filename.toLowerCase().endsWith(".csv")) {
    const matrix = parseCsv(buffer.toString("utf-8"));
    return rowsFromMatrix(matrix);
  }

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  const worksheet = workbook.worksheets[0];
  if (!worksheet) return [];

  const matrix: string[][] = [];
  worksheet.eachRow({ includeEmpty: false }, (row) => {
    const values = (row.values as ExcelJS.CellValue[]).slice(1);
    matrix.push(values.map(cellToString));
  });

  return rowsFromMatrix(matrix);
}
