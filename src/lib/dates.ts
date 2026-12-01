const jstDateFormatter = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const jstTimeFormatter = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const weekdays = ["日", "月", "火", "水", "木", "金", "土"];

export function jstDate(now: Date): string {
  const parts = jstDateFormatter.formatToParts(now);
  const year = parts.find(({ type }) => type === "year")?.value.padStart(4, "0");
  const month = parts.find(({ type }) => type === "month")?.value;
  const day = parts.find(({ type }) => type === "day")?.value;

  return `${year}-${month}-${day}`;
}

export function jstTime(now: Date): string {
  return jstTimeFormatter.format(now);
}

export function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) {
    return false;
  }

  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function isTime(value: unknown): value is string {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function calendarDate(date: string): Date {
  if (!isDate(date)) {
    throw new RangeError("日付は YYYY-MM-DD で指定してください。");
  }

  return new Date(`${date}T00:00:00Z`);
}

export function addDays(date: string, days: number): string {
  if (!Number.isInteger(days)) {
    throw new RangeError("日数は整数で指定してください。");
  }

  const result = calendarDate(date);
  result.setUTCDate(result.getUTCDate() + days);
  const value = result.toISOString().slice(0, 10);
  if (!isDate(value)) {
    throw new RangeError("日付が扱える範囲を超えています。");
  }

  return value;
}

export function dateRange(start: string, count: number): string[] {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError("日数は0以上の整数で指定してください。");
  }

  return Array.from({ length: count }, (_, index) => addDays(start, index));
}

export function weekday(date: string): number {
  return calendarDate(date).getUTCDay();
}

export function startOfWeek(date: string): string {
  const daysSinceMonday = (weekday(date) + 6) % 7;
  return addDays(date, -daysSinceMonday);
}

export function isWeekend(date: string): boolean {
  const day = weekday(date);
  return day === 0 || day === 6;
}

export function formatDate(date: string): string {
  const value = calendarDate(date);
  const month = value.getUTCMonth() + 1;
  const day = value.getUTCDate();
  return `${month}月${day}日（${weekdays[value.getUTCDay()]}）`;
}
