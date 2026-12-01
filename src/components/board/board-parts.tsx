import Link from "next/link";
import { Icon } from "@/components/icon";
import { jstDate, jstTime, weekday } from "@/lib/dates";
import type { BoardData, ChangeRecord, DutyCategory, DutySlot } from "@/lib/types";

const weekdayLabels = ["日", "月", "火", "水", "木", "金", "土"];

export function BoardDate({ date }: { date: string }) {
  return (
    <span className="board-date-label">
      <time className="board-tabular" dateTime={date}>
        {date}
      </time>
      <span>（{weekdayLabels[weekday(date)]}）</span>
    </span>
  );
}

export function dutyHours(category: DutyCategory) {
  const nextDay = category.endTime < category.startTime ? "翌" : "";
  return `${category.startTime}–${nextDay}${category.endTime}`;
}

export function BoardLoading({ unavailable }: { unavailable?: boolean }) {
  return (
    <div className="panel board-empty" role="status">
      {unavailable ? "当番データを表示できません。" : "当番データを読み込んでいます。"}
    </div>
  );
}

export function SlotStatus({ assigned }: { assigned: boolean }) {
  return (
    <span className={`board-status ${assigned ? "is-covered" : "is-gap"}`}>
      <span className="board-status-dot" aria-hidden="true" />
      {assigned ? "割当済み" : "未割当"}
    </span>
  );
}

export function GapLinks({ slots }: { slots: DutySlot[] }) {
  if (slots.length === 0) {
    return (
      <div className="board-positive">
        <Icon name="check" size={18} />
        <span>この期間の当番はすべて割り当て済みです。</span>
      </div>
    );
  }

  return (
    <ul className="board-linked-list">
      {slots.map(({ date, category }) => (
        <li key={`${date}-${category.id}`}>
          <Link href={`/rota/${date}`} className="board-linked-row">
            <span className="board-row-icon">
              <Icon name="alert" size={16} />
            </span>
            <span className="board-row-main">
              <strong>
                <BoardDate date={date} />
              </strong>
              <span className="muted">
                {category.name} <span className="board-tabular">{dutyHours(category)}</span>
              </span>
            </span>
            <span className="board-row-action">
              <span>割り当てる</span>
              <Icon name="arrow-right" size={16} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function HistoryList({
  records,
  categories,
  withDutyDate = false,
}: {
  records: ChangeRecord[];
  categories: BoardData["categories"];
  withDutyDate?: boolean;
}) {
  if (records.length === 0) {
    return <p className="muted board-empty">交代・代理の記録はありません。</p>;
  }

  const categoryNames = new Map(categories.map(({ id, name }) => [id, name]));

  return (
    <ol className="board-history">
      {records.map((record) => {
        const recordedAt = new Date(record.recordedAt);

        return (
          <li key={record.id}>
            <div className="board-history-meta">
              <span className="pill">{record.kind === "substitute" ? "当日代理" : "交代"}</span>
              <span>{categoryNames.get(record.categoryId) ?? "当番"}</span>
              <time className="muted board-tabular" dateTime={record.recordedAt}>
                {jstDate(recordedAt)} {jstTime(recordedAt)}
              </time>
            </div>
            <div className="board-history-people">
              {withDutyDate && (
                <span className="muted">
                  対象{" "}
                  <time className="board-tabular" dateTime={record.date}>
                    {record.date}
                  </time>
                </span>
              )}
              <strong>{record.fromName}</strong>
              <Icon name="arrow-right" size={15} />
              <strong>{record.toName}</strong>
            </div>
            <p className="muted">{record.reason}</p>
          </li>
        );
      })}
    </ol>
  );
}
