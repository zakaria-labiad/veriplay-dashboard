import readXlsxFile from "read-excel-file";

export type ImportRow = Record<string, string>;

export type ImportDraft = {
  fileName: string;
  columns: string[];
  rows: ImportRow[];
};

export function normalizeImportKey(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export async function parseImportFile(file: File): Promise<ImportDraft> {
  const fileName = file.name.toLowerCase();

  if (fileName.endsWith(".csv")) {
    return parseCsvFile(file);
  }

  if (!fileName.endsWith(".xlsx")) {
    throw new Error("Choose a CSV or XLSX file.");
  }

  return parseExcelFile(file);
}

async function parseExcelFile(file: File): Promise<ImportDraft> {
  const rows = await readXlsxFile(file);

  if (rows.length === 0) {
    throw new Error("The selected file has no sheets.");
  }

  return buildDraft(
    file.name,
    rows.map((row) => row.map((cell) => (cell == null ? "" : String(cell))))
  );
}

async function parseCsvFile(file: File): Promise<ImportDraft> {
  return buildDraft(file.name, parseCsv(await file.text()));
}

function buildDraft(fileName: string, rows: string[][]): ImportDraft {
  const [headerRow, ...dataRows] = rows;
  const columns = (headerRow ?? []).map((column) => column.trim()).filter(Boolean);

  if (columns.length === 0 || dataRows.length === 0) {
    throw new Error("The selected file does not contain importable rows.");
  }

  return {
    fileName,
    columns,
    rows: dataRows.map((row) =>
      columns.reduce<ImportRow>((mapped, column) => {
        mapped[column] = (row[columns.indexOf(column)] ?? "").trim();
        return mapped;
      }, {})
    )
  };
}

function parseCsv(content: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < content.length; index += 1) {
    const char = content[index];
    const next = content[index + 1];

    if (char === '"' && quoted && next === '"') {
      cell += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(cell);
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") {
        index += 1;
      }
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }

  row.push(cell);
  if (row.some((value) => value.trim())) {
    rows.push(row);
  }
  return rows;
}

export function saveImportDraft(key: string, draft: ImportDraft) {
  window.sessionStorage.setItem(key, JSON.stringify(draft));
}

export function loadImportDraft(key: string): ImportDraft | null {
  const value = window.sessionStorage.getItem(key);
  if (!value) {
    return null;
  }

  try {
    const draft = JSON.parse(value) as ImportDraft;
    if (!Array.isArray(draft.columns) || !Array.isArray(draft.rows)) {
      return null;
    }
    return draft;
  } catch {
    return null;
  }
}

export function clearImportDraft(key: string) {
  window.sessionStorage.removeItem(key);
}
