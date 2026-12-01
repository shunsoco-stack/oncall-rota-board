import { addDays, dateRange, jstDate } from "./dates";
import { getDaySlots } from "./rota";
import type { BoardData } from "./types";

function csvCell(value: string): string {
  const formula = /^[\s\uFEFF]*[=+\-@]/.test(value) || /^[\t\r\n]/.test(value);
  const text = formula ? "'" + value : value;
  return '"' + text.replace(/"/g, '""') + '"';
}

export function exportCsv(board: BoardData, now = new Date()) {
  const today = jstDate(now);
  const dates = new Set([
    ...dateRange(addDays(today, -7), 22),
    ...board.assignments.map(({ date }) => date),
  ]);
  const rows = [["日付", "区分", "開始", "終了", "担当者", "割り当て状況"]];

  for (const date of [...dates].sort()) {
    for (const { category, person } of getDaySlots(board, date)) {
      rows.push([
        date,
        category.name,
        category.startTime,
        category.endTime,
        person?.name ?? "",
        person ? "割当済み" : "未割当",
      ]);
    }
  }

  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  return {
    filename: "oncall-rota-" + today + ".csv",
    content: "\uFEFF" + csv + "\r\n",
  };
}
