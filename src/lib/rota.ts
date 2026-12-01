import { addDays, dateRange, isDate, isTime, isWeekend, jstDate } from "./dates";
import { MAX_NAME_LENGTH, MAX_REASON_LENGTH } from "./types";
import type { BoardData, DutyCategory, DutySlot, TransferInput } from "./types";

export function isCategoryActive(category: DutyCategory, date: string): boolean {
  return category.days === "all" || isWeekend(date);
}

export function getDaySlots(data: BoardData, date: string): DutySlot[] {
  if (!isDate(date)) {
    throw new Error("正しい日付を指定してください。");
  }

  const assignments = data.assignments.filter((entry) => entry.date === date);
  return data.categories
    .filter((category) => isCategoryActive(category, date))
    .map((category) => {
      const assignment = assignments.find((entry) => entry.categoryId === category.id) ?? null;
      const person = data.people.find((entry) => entry.id === assignment?.personId) ?? null;

      return { date, category, assignment, person };
    });
}

export function getActiveSlots(data: BoardData, date: string, time: string): DutySlot[] {
  if (!isTime(time)) {
    throw new Error("正しい時刻を指定してください。");
  }

  const previous = getDaySlots(data, addDays(date, -1)).filter(({ category }) => {
    return category.startTime > category.endTime && time < category.endTime;
  });
  const current = getDaySlots(data, date).filter(({ category }) => {
    const { startTime, endTime } = category;

    return startTime <= time && (startTime > endTime || time < endTime);
  });

  return [...previous, ...current];
}

export function getUnassigned(data: BoardData, start: string, days: number): DutySlot[] {
  return dateRange(start, days)
    .flatMap((date) => getDaySlots(data, date))
    .filter((slot) => !slot.person);
}

export function getAssignmentWarnings(
  data: BoardData,
  date: string,
  categoryId: string,
  personId: string,
): string[] {
  const person = data.people.find((entry) => entry.id === personId);
  if (!person) {
    return [];
  }

  const warnings: string[] = [];
  const otherDuties = getDaySlots(data, date).filter(
    (slot) => slot.category.id !== categoryId && slot.person?.id === personId,
  );

  if (otherDuties.length > 0) {
    const names = otherDuties.map((slot) => slot.category.name).join("、");
    warnings.push(`${person.name}さんは同じ日の「${names}」にも入っています。`);
  }

  if (isWeekend(date) && !person.holidayAvailable) {
    warnings.push(`${person.name}さんは休日対応が難しいメンバーです。`);
  }

  return warnings;
}

function requireDutySlot(data: BoardData, date: string, categoryId: string): DutySlot {
  const slot = getDaySlots(data, date).find((entry) => entry.category.id === categoryId);
  if (!slot) {
    throw new Error("この日には指定した区分の当番枠がありません。");
  }

  return slot;
}

export function assignDuty(
  data: BoardData,
  date: string,
  categoryId: string,
  personId: string | null,
): BoardData {
  const slot = requireDutySlot(data, date, categoryId);

  if (personId === null) {
    if (!slot.assignment) {
      return data;
    }

    return { ...data, assignments: data.assignments.filter((entry) => entry !== slot.assignment) };
  }

  if (!data.people.some((entry) => entry.id === personId)) {
    throw new Error("メンバーが見つかりません。");
  }

  if (slot.assignment?.personId === personId) {
    return data;
  }

  if (slot.assignment) {
    throw new Error("担当の変更は交代・代理から記録してください。");
  }

  return { ...data, assignments: [...data.assignments, { date, categoryId, personId }] };
}

function nextHistoryId(data: BoardData, now: Date): string {
  const ids = new Set(data.history.map((entry) => entry.id));
  const prefix = `change-${now.getTime().toString(36)}`;
  let sequence = data.history.length;
  let id = `${prefix}-${sequence}`;

  while (ids.has(id)) {
    sequence += 1;
    id = `${prefix}-${sequence}`;
  }

  return id;
}

export function transferDuty(data: BoardData, input: TransferInput, now: Date): BoardData {
  const { date, categoryId, personId, kind } = input;
  const slot = requireDutySlot(data, date, categoryId);
  const target = data.people.find((person) => person.id === personId);
  const reason = input.reason.trim();

  if (!slot.assignment || !slot.person) {
    throw new Error("担当が入っている当番枠を選んでください。");
  }

  if (!target || target.id === slot.person.id) {
    throw new Error("現在の担当者と異なるメンバーを選んでください。");
  }

  if (kind !== "swap" && kind !== "substitute") {
    throw new Error("交代または当日代理を選んでください。");
  }

  if (kind === "substitute" && date !== jstDate(now)) {
    throw new Error("当日代理は日本時間の今日の当番に記録できます。");
  }

  if (!reason || reason.length > MAX_REASON_LENGTH) {
    throw new Error(`理由を1〜${MAX_REASON_LENGTH}文字で入力してください。`);
  }

  const assignments = data.assignments.map((entry) =>
    entry === slot.assignment ? { ...entry, personId } : entry,
  );

  return {
    ...data,
    assignments,
    history: [
      {
        id: nextHistoryId(data, now),
        date,
        categoryId,
        fromPersonId: slot.person.id,
        toPersonId: target.id,
        fromName: slot.person.name,
        toName: target.name,
        kind,
        reason,
        recordedAt: now.toISOString(),
      },
      ...data.history,
    ],
  };
}

export function saveCategory(data: BoardData, category: DutyCategory): BoardData {
  const name = category.name.trim();

  if (!category.id.trim()) {
    throw new Error("区分を識別できませんでした。");
  }

  if (!name || name.length > MAX_NAME_LENGTH) {
    throw new Error(`区分名を1〜${MAX_NAME_LENGTH}文字で入力してください。`);
  }

  if (data.categories.some((entry) => entry.id !== category.id && entry.name === name)) {
    throw new Error("同じ名前の区分があります。");
  }

  if (category.days !== "all" && category.days !== "weekends") {
    throw new Error("当番枠を設ける曜日を選んでください。");
  }

  if (
    !isTime(category.startTime) ||
    !isTime(category.endTime) ||
    category.startTime === category.endTime
  ) {
    throw new Error("開始時刻と終了時刻は異なる時刻を指定してください。");
  }

  const hasAssignmentsOutsideRule = data.assignments.some(
    (entry) => entry.categoryId === category.id && !isCategoryActive(category, entry.date),
  );

  if (hasAssignmentsOutsideRule) {
    throw new Error(
      "設定後の対象曜日に含まれない担当があります。当番表で割り当てを解除してください。",
    );
  }

  const updated = { ...category, name };
  const exists = data.categories.some((entry) => entry.id === category.id);
  const categories = exists
    ? data.categories.map((entry) => (entry.id === category.id ? updated : entry))
    : [...data.categories, updated];

  return { ...data, categories };
}

export function deleteCategory(data: BoardData, id: string): BoardData {
  if (!data.categories.some((category) => category.id === id)) {
    throw new Error("区分が見つかりません。");
  }

  if (data.categories.length === 1) {
    throw new Error("当番区分は1件以上必要です。");
  }

  if (data.assignments.some((entry) => entry.categoryId === id)) {
    throw new Error("当番が入っている区分です。当番表で割り当てを解除してください。");
  }

  if (data.history.some((entry) => entry.categoryId === id)) {
    throw new Error("交代履歴に記録されている区分です。区分名や時間の変更はできます。");
  }

  return { ...data, categories: data.categories.filter((category) => category.id !== id) };
}
