import { isDate, isTime, jstDate } from "./dates";
import { isCategoryActive } from "./rota";
import type { Assignment, BoardData, ChangeRecord, DutyCategory, Person } from "./types";

const backupFormat = "oncall-rota-board";

type JsonObject = Record<string, unknown>;
export type BackupResult = { ok: true; board: BoardData } | { ok: false; message: string };

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isTimestamp(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const milliseconds = Date.parse(value);
  return Number.isFinite(milliseconds) && new Date(milliseconds).toISOString() === value;
}

function isPerson(value: unknown): value is Person {
  return (
    isObject(value) &&
    hasText(value.id) &&
    hasText(value.name) &&
    typeof value.note === "string" &&
    typeof value.holidayAvailable === "boolean"
  );
}

function isCategory(value: unknown): value is DutyCategory {
  return (
    isObject(value) &&
    hasText(value.id) &&
    hasText(value.name) &&
    (value.days === "all" || value.days === "weekends") &&
    isTime(value.startTime) &&
    isTime(value.endTime)
  );
}

function isAssignment(value: unknown): value is Assignment {
  return (
    isObject(value) && isDate(value.date) && hasText(value.categoryId) && hasText(value.personId)
  );
}

function isChange(value: unknown): value is ChangeRecord {
  return (
    isObject(value) &&
    hasText(value.id) &&
    isDate(value.date) &&
    hasText(value.categoryId) &&
    hasText(value.fromPersonId) &&
    hasText(value.toPersonId) &&
    value.fromPersonId !== value.toPersonId &&
    hasText(value.fromName) &&
    hasText(value.toName) &&
    (value.kind === "swap" || value.kind === "substitute") &&
    hasText(value.reason) &&
    isTimestamp(value.recordedAt)
  );
}

function hasUniqueKeys<T>(items: T[], keyOf: (item: T) => string): boolean {
  return new Set(items.map(keyOf)).size === items.length;
}

export function isBoardData(value: unknown): value is BoardData {
  if (
    !isObject(value) ||
    value.version !== 1 ||
    !hasText(value.organization) ||
    !Array.isArray(value.people) ||
    !Array.isArray(value.categories) ||
    !Array.isArray(value.assignments) ||
    !Array.isArray(value.history) ||
    !value.people.every(isPerson) ||
    !value.categories.every(isCategory) ||
    !value.assignments.every(isAssignment) ||
    !value.history.every(isChange)
  ) {
    return false;
  }

  const personIds = new Set(value.people.map((person) => person.id));
  const categoryIds = new Set(value.categories.map((category) => category.id));
  return (
    personIds.size === value.people.length &&
    categoryIds.size === value.categories.length &&
    hasUniqueKeys(value.assignments, ({ date, categoryId }) =>
      JSON.stringify([date, categoryId]),
    ) &&
    hasUniqueKeys(value.history, ({ id }) => id) &&
    value.assignments.every(
      ({ categoryId, personId }) => categoryIds.has(categoryId) && personIds.has(personId),
    )
  );
}

export function exportBackup(board: BoardData, now = new Date()) {
  return {
    filename: "oncall-rota-backup-" + jstDate(now) + ".json",
    content: JSON.stringify(
      { format: backupFormat, exportedAt: now.toISOString(), board },
      null,
      2,
    ),
  };
}

export function parseBackup(text: string, now = new Date()): BackupResult {
  let value: unknown;
  try {
    value = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    return { ok: false, message: "JSONを読み込めません。バックアップファイルを確認してください。" };
  }

  if (
    !isObject(value) ||
    value.format !== backupFormat ||
    !isTimestamp(value.exportedAt) ||
    !isBoardData(value.board)
  ) {
    return { ok: false, message: "このボードの有効なバックアップ形式ではありません。" };
  }

  if (
    Date.parse(value.exportedAt) > now.getTime() ||
    value.board.history.some(({ recordedAt }) => Date.parse(recordedAt) > now.getTime())
  ) {
    return { ok: false, message: "未来の書き出し日時または交代記録が含まれています。" };
  }

  const { board } = value;
  if (board.categories.some(({ startTime, endTime }) => startTime === endTime)) {
    return { ok: false, message: "開始時刻と終了時刻が同じ当番区分が含まれています。" };
  }

  const categories = new Map(board.categories.map((category) => [category.id, category]));
  const hasInvalidDuty = board.assignments.some(({ date, categoryId }) => {
    const category = categories.get(categoryId);
    return !category || !isCategoryActive(category, date);
  });
  if (hasInvalidDuty) {
    return { ok: false, message: "当番区分の曜日設定に合わない割り当てが含まれています。" };
  }

  return { ok: true, board };
}
