import { addDays, dateRange } from "./dates";
import { getDaySlots } from "./rota";
import type { BoardData, CoverageReport, CoverageStreak, Person } from "./types";

function personStreaks(
  person: Person,
  dates: Set<string>,
  windowStart: string,
  windowEnd: string,
): CoverageStreak[] {
  const streaks: CoverageStreak[] = [];
  let current: CoverageStreak | undefined;

  function addRun() {
    if (
      current &&
      current.days > 1 &&
      current.endDate >= windowStart &&
      current.startDate <= windowEnd
    ) {
      streaks.push(current);
    }
  }

  for (const date of [...dates].sort()) {
    if (current && addDays(date, -1) === current.endDate) {
      current.endDate = date;
      current.days += 1;
    } else {
      addRun();
      current = { person, startDate: date, endDate: date, days: 1 };
    }
  }

  addRun();
  return streaks;
}

export function getCoverage(data: BoardData, start: string, days = 7): CoverageReport {
  const dates = dateRange(start, days);
  const end = dates.at(-1);
  const slots = dates.flatMap((date) => getDaySlots(data, date));
  const gaps = slots.filter((slot) => !slot.person);

  if (!end) {
    return { gaps, streaks: [], total: 0, assigned: 0 };
  }

  const datesByPerson = new Map<string, Set<string>>();
  for (const assignment of data.assignments) {
    const personDates = datesByPerson.get(assignment.personId) ?? new Set<string>();
    personDates.add(assignment.date);
    datesByPerson.set(assignment.personId, personDates);
  }

  const streaks = data.people.flatMap((person) => {
    const personDates = datesByPerson.get(person.id);
    return personDates ? personStreaks(person, personDates, start, end) : [];
  });
  streaks.sort(
    (left, right) => right.days - left.days || left.startDate.localeCompare(right.startDate),
  );

  return { gaps, streaks, total: slots.length, assigned: slots.length - gaps.length };
}
