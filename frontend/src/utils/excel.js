import { parseDate } from "./format";

const FORMATS = { date: "mmm d, yyyy", money: "#,##0.00" };

// Excel dates have no time zone, so the cell gets the day people see in the app.
function excelDate(value) {
  const date = parseDate(value);
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

function toCell(value, type) {
  if (value === null || value === undefined || value === "") return null;
  if (type === "date") return { value: excelDate(value), type: Date, format: FORMATS.date, align: "left" };
  if (type === "money") return { value: Number(value), type: Number, format: FORMATS.money };
  if (type === "number") return { value: Number(value), type: Number };
  // Always text, so a name starting with "=" can't run as a formula.
  return { value: String(value), type: String };
}

// Downloads an Excel workbook. Each sheet is { name, rows, columns, totals }:
// - columns: { header, value: (row) => ..., type: "date" | "money" | "number", width }
// - totals: optional last row in bold, with one value per column
export async function downloadExcel(fileName, sheets) {
  // Loaded on the first export, so it doesn't slow down opening the site.
  const { default: writeExcelFile } = await import("write-excel-file/browser");

  await writeExcelFile(sheets.map(({ name, rows, columns, totals }) => ({
    sheet: name,
    stickyRowsCount: 1,
    columns: columns.map(({ width = 16 }) => ({ width })),
    data: [
      columns.map(({ header, type }) => ({
        value: header, type: String, fontWeight: "bold", align: type === "money" || type === "number" ? "right" : "left",
      })),
      ...rows.map((row) => columns.map(({ value, type }) => toCell(value(row), type))),
      ...(totals ? [columns.map(({ type }, index) => {
        const cell = toCell(totals[index], type);
        return cell && { ...cell, fontWeight: "bold" };
      })] : []),
    ],
  }))).toFile(`${fileName}.xlsx`);
}
