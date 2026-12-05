import * as XLSX from "xlsx";

export function getPaymentMonth(record: Record<string, unknown>) {
  const values = [record["Billing Month"], record["For Month"], record.Month, record.Period, record.Timestamp];
  for (const value of values) {
    if (typeof value === "number") {
      const date = XLSX.SSF.parse_date_code(value);
      if (date) return `${date.y}-${String(date.m).padStart(2, "0")}`;
    }
    if (typeof value !== "string" || !value.trim()) continue;
    const text = value.trim();
    const match = /^(\d{4})[-/](\d{1,2})/.exec(text);
    if (match && Number(match[2]) >= 1 && Number(match[2]) <= 12) {
      return `${match[1]}-${String(Number(match[2])).padStart(2, "0")}`;
    }
    const parsedDate = new Date(text);
    if (!Number.isNaN(parsedDate.getTime())) {
      return `${parsedDate.getFullYear()}-${String(parsedDate.getMonth() + 1).padStart(2, "0")}`;
    }
  }
  return "";
}
