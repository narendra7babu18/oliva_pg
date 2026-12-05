import fs from "node:fs";
import path from "node:path";
import * as XLSX from "xlsx";

export function appendExcel(sheetName: string, record: Record<string, unknown>) {
  const dataDirectory = path.join(process.cwd(), "data");
  fs.mkdirSync(dataDirectory, { recursive: true });
  const filePath = path.join(dataDirectory, "oliva-pgms.xlsx");
  let workbook: XLSX.WorkBook;

  if (fs.existsSync(filePath)) {
    workbook = XLSX.read(fs.readFileSync(filePath), { type: "buffer" });
  } else {
    workbook = XLSX.utils.book_new();
  }

  const existing = workbook.Sheets[sheetName]
    ? XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[sheetName])
    : [];
  existing.push(record);
  const worksheet = XLSX.utils.json_to_sheet(existing);
  if (workbook.Sheets[sheetName]) workbook.Sheets[sheetName] = worksheet;
  else XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  const output = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
  fs.writeFileSync(filePath, output);
  return filePath;
}

export function readExcel(sheetName: string): Record<string, unknown>[] {
  const filePath = path.join(process.cwd(), "data", "oliva-pgms.xlsx");
  if (!fs.existsSync(filePath)) return [];
  const workbook = XLSX.read(fs.readFileSync(filePath), { type: "buffer" });
  if (!workbook.Sheets[sheetName]) return [];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[sheetName]);
}

export function updateExcel(
  sheetName: string,
  matches: (record: Record<string, unknown>) => boolean,
  update: (record: Record<string, unknown>) => Record<string, unknown>,
): number {
  const filePath = path.join(process.cwd(), "data", "oliva-pgms.xlsx");
  if (!fs.existsSync(filePath)) return 0;
  const workbook = XLSX.read(fs.readFileSync(filePath), { type: "buffer" });
  const worksheet = workbook.Sheets[sheetName];
  if (!worksheet) return 0;
  const records = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet);
  let updated = 0;
  const nextRecords = records.map(record => {
    if (!matches(record)) return record;
    updated += 1;
    return update(record);
  });
  if (updated > 0) {
    workbook.Sheets[sheetName] = XLSX.utils.json_to_sheet(nextRecords);
    fs.writeFileSync(filePath, XLSX.write(workbook, { bookType: "xlsx", type: "buffer" }));
  }
  return updated;
}
