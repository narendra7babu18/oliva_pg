import fs from "node:fs";
import path from "node:path";
import * as XLSX from "xlsx";

const residentDataSheets = ["Registrations", "Payments", "Complaints"];

export type ExcelResidentDeletionBackup = {
  filePath: string;
  contents: Buffer;
};

export class ExcelResidentDeletionError extends Error {
  constructor(message: string, readonly restoreFailed: boolean) {
    super(message);
    this.name = "ExcelResidentDeletionError";
  }
}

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

export function deleteExcelResidentRecords(residentId: string): {
  backup: ExcelResidentDeletionBackup | null;
  deletedBySheet: Record<string, number>;
} {
  const filePath = path.join(process.cwd(), "data", "oliva-pgms.xlsx");
  const deletedBySheet: Record<string, number> = {
    Registrations: 0,
    Payments: 0,
    Complaints: 0,
  };
  if (!fs.existsSync(filePath)) return { backup: null, deletedBySheet };

  const contents = fs.readFileSync(filePath);
  const workbook = XLSX.read(contents, { type: "buffer" });
  let totalDeleted = 0;
  for (const sheet of residentDataSheets) {
    const worksheet = workbook.Sheets[sheet];
    if (!worksheet) continue;
    const records = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet);
    const remaining = records.filter(record => String(record["Resident ID"] ?? "") !== residentId);
    deletedBySheet[sheet] = records.length - remaining.length;
    totalDeleted += deletedBySheet[sheet];
    if (deletedBySheet[sheet] > 0) workbook.Sheets[sheet] = XLSX.utils.json_to_sheet(remaining);
  }

  if (totalDeleted === 0) return { backup: null, deletedBySheet };
  try {
    fs.writeFileSync(filePath, XLSX.write(workbook, { bookType: "xlsx", type: "buffer" }));
  } catch (error) {
    try {
      fs.writeFileSync(filePath, contents);
    } catch (restoreError) {
      console.error("Could not restore workbook after resident record deletion failed:", restoreError);
      throw new ExcelResidentDeletionError("Workbook update and rollback both failed.", true);
    }
    throw error;
  }
  return { backup: { filePath, contents }, deletedBySheet };
}

export function restoreExcelResidentDeletion(backup: ExcelResidentDeletionBackup) {
  fs.writeFileSync(backup.filePath, backup.contents);
}
