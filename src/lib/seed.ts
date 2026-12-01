import { addDays, dateRange, isWeekend, jstDate } from "./dates";
import type { Assignment, BoardData, ChangeKind, DutyCategory, Person } from "./types";

const demoPeople: Person[] = [
  { id: "minato", name: "ミナト", holidayAvailable: true, note: "一次受付。待機用の端末を使用。" },
  { id: "chise", name: "チセ", holidayAvailable: true, note: "開店前の引き継ぎも対応可。" },
  { id: "tsuzuri", name: "ツヅリ", holidayAvailable: false, note: "平日の夜間を中心に対応。" },
  { id: "koma", name: "コマ", holidayAvailable: true, note: "休日の日中に引き受けやすい。" },
  { id: "nagi", name: "ナギ", holidayAvailable: true, note: "設備の問い合わせに対応可。" },
  { id: "machi", name: "マチ", holidayAvailable: false, note: "平日のみ。引き継ぎは共有メモへ。" },
];

const demoCategories: DutyCategory[] = [
  { id: "night", name: "夜間当番", days: "all", startTime: "18:00", endTime: "09:00" },
  { id: "holiday", name: "休日当番", days: "weekends", startTime: "09:00", endTime: "18:00" },
];

type NightPlan = [preferred: string | null, weekendAlternate?: string];

// 直近7日から2週間先までの予定。休日に入れない人には別の担当を用意する。
const nightPlan: NightPlan[] = [
  ["nagi"],
  ["tsuzuri", "chise"],
  ["chise"],
  ["koma"],
  ["machi", "minato"],
  ["tsuzuri", "koma"],
  ["chise"],
  ["minato"],
  ["minato"],
  [null],
  ["koma"],
  ["machi", "nagi"],
  [null],
  ["chise"],
  ["koma"],
  ["minato"],
  ["tsuzuri", "koma"],
  ["chise"],
  ["nagi"],
  ["machi", "chise"],
  ["tsuzuri", "minato"],
  ["nagi"],
];

const holidayPlan = [
  ["koma", "nagi"],
  ["nagi", "minato"],
  ["chise", "koma"],
  ["koma", "chise"],
  ["nagi", "chise"],
  ["minato", "nagi"],
  ["chise", "koma"],
];

const earlierChanges: {
  dutyDay: number;
  recordedDay: number;
  time: string;
  fromPersonId: string;
  kind: ChangeKind;
  reason: string;
}[] = [
  {
    dutyDay: -1,
    recordedDay: -1,
    time: "17:35",
    fromPersonId: "nagi",
    kind: "substitute",
    reason: "待機端末の受け渡しが間に合わず、急きょ代理を依頼。",
  },
  {
    dutyDay: -3,
    recordedDay: -4,
    time: "12:20",
    fromPersonId: "koma",
    kind: "swap",
    reason: "閉店後の機器点検と重なったため交代。",
  },
  {
    dutyDay: -6,
    recordedDay: -7,
    time: "15:45",
    fromPersonId: "nagi",
    kind: "swap",
    reason: "翌朝の開店準備を担当するため交代。",
  },
];

function demoAssignments(today: string): Assignment[] {
  const first = addDays(today, -7);
  const dates = dateRange(first, nightPlan.length);
  const holidayGap = dateRange(addDays(today, 8), 6).find(isWeekend);
  const assignments: Assignment[] = [];
  let holidayIndex = 0;

  for (const [index, date] of dates.entries()) {
    const [preferred, weekendAlternate] = nightPlan[index];
    const weekend = isWeekend(date);
    const nightPerson = weekend ? (weekendAlternate ?? preferred) : preferred;

    if (nightPerson) {
      assignments.push({ date, categoryId: "night", personId: nightPerson });
    }

    if (weekend) {
      const [firstChoice, alternate] = holidayPlan[holidayIndex];
      if (date !== holidayGap) {
        const personId = firstChoice === nightPerson ? alternate : firstChoice;
        assignments.push({ date, categoryId: "holiday", personId });
      }

      holidayIndex += 1;
    }
  }

  return assignments;
}

function demoPerson(id: string | undefined): Person {
  const person = demoPeople.find((entry) => entry.id === id);
  if (!person) {
    throw new Error("デモの当番に対応するメンバーがいません。");
  }

  return person;
}

export function createSeed(now: Date): BoardData {
  const today = jstDate(now);
  const assignments = demoAssignments(today);
  const history = earlierChanges.map((change, index) => {
    const date = addDays(today, change.dutyDay);
    const recordedDate = addDays(today, change.recordedDay);
    const assignment = assignments.find(
      (entry) => entry.date === date && entry.categoryId === "night",
    );
    const from = demoPerson(change.fromPersonId);
    const to = demoPerson(assignment?.personId);

    return {
      id: `demo-change-${index + 1}`,
      date,
      categoryId: "night",
      fromPersonId: from.id,
      toPersonId: to.id,
      fromName: from.name,
      toName: to.name,
      kind: change.kind,
      reason: change.reason,
      recordedAt: new Date(`${recordedDate}T${change.time}:00+09:00`).toISOString(),
    };
  });

  return {
    version: 1,
    organization: "（架空）北口サポート",
    people: demoPeople.map((person) => ({ ...person })),
    categories: demoCategories.map((category) => ({ ...category })),
    assignments,
    history,
  };
}
