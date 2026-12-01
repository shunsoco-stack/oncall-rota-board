"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useBoard } from "@/components/board-provider";
import { Icon } from "@/components/icon";
import { addDays, dateRange, isDate, isWeekend, startOfWeek } from "@/lib/dates";
import { getDaySlots, getUnassigned } from "@/lib/rota";
import type { BoardData } from "@/lib/types";
import { BoardDate, BoardLoading, dutyHours, GapLinks } from "./board-parts";
import { CategoryEditor } from "./category-editor";

const DAYS_IN_WEEK = 7;

export function WeekBoard() {
  const { data, today } = useBoard();

  return (
    <>
      <header className="page-heading">
        <p className="eyebrow">当番カレンダー</p>
        <h1>当番表</h1>
        <p>未割当を確認し、日ごとの当番を割り当て・変更できます。</p>
      </header>
      {data && today ? (
        <WeekContent data={data} today={today} />
      ) : (
        <BoardLoading unavailable={Boolean(today)} />
      )}
    </>
  );
}

function WeekContent({ data, today }: { data: BoardData; today: string }) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [filter, setFilter] = useState("");
  const firstDay = addDays(startOfWeek(today), weekOffset * DAYS_IN_WEEK);
  const dates = dateRange(firstDay, DAYS_IN_WEEK);
  const lastDay = dates[dates.length - 1];
  const selectedCategory = data.categories.find(({ id }) => id === filter);
  const gaps = getUnassigned(data, firstDay, DAYS_IN_WEEK).filter(
    ({ category }) => !selectedCategory || category.id === selectedCategory.id,
  );

  return (
    <div className="board-stack">
      <section className="panel board-week-controls">
        <div className="board-section-head board-week-head">
          <div>
            <p className="eyebrow">{weekOffset === 0 ? "今週" : "週表示"}</p>
            <h2 className="board-week-range board-tabular" aria-live="polite">
              <time dateTime={firstDay}>{firstDay}</time>
              <span aria-hidden="true"> – </span>
              <span className="sr-only">から</span>
              <time dateTime={lastDay}>{lastDay}</time>
            </h2>
          </div>
          <nav className="board-week-navigation" aria-label="表示する週">
            <button
              type="button"
              className="button board-icon-button"
              aria-label="前の週"
              onClick={() => setWeekOffset((current) => current - 1)}
            >
              <Icon name="chevron-left" size={20} />
            </button>
            <button type="button" className="button" onClick={() => setWeekOffset(0)}>
              今週
            </button>
            <button
              type="button"
              className="button board-icon-button"
              aria-label="次の週"
              onClick={() => setWeekOffset((current) => current + 1)}
            >
              <Icon name="chevron-right" size={20} />
            </button>
          </nav>
        </div>
        <div className="board-week-tools">
          <label className="field board-week-filter">
            <span>区分で絞り込む</span>
            <select
              value={selectedCategory?.id ?? ""}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="">すべての当番区分</option>
              {data.categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <JumpToDate key={firstDay} initialDate={weekOffset === 0 ? today : firstDay} />
        </div>
      </section>

      <section className="panel board-week-gaps">
        <div className="board-section-head">
          <div>
            <h2>表示中の未割当</h2>
            <p className="muted">対応が必要な当番から確認できます。</p>
          </div>
          {gaps.length > 0 && <span className="board-count">{gaps.length} 枠</span>}
        </div>
        <GapLinks slots={gaps} />
      </section>

      <section className="board-week" aria-label="当番カレンダー">
        {dates.map((date) => (
          <WeekDay
            data={data}
            date={date}
            key={date}
            today={today}
            categoryId={selectedCategory?.id}
          />
        ))}
      </section>

      <CategoryEditor data={data} />
    </div>
  );
}

function JumpToDate({ initialDate }: { initialDate: string }) {
  const router = useRouter();
  const [date, setDate] = useState(initialDate);

  function openDate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isDate(date)) {
      router.push(`/rota/${date}`);
    }
  }

  return (
    <form className="board-date-jump" onSubmit={openDate} aria-label="日付で開く">
      <label className="field">
        <span>日付で開く</span>
        <input
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          required
        />
      </label>
      <button className="button" type="submit" disabled={!isDate(date)}>
        開く <Icon name="arrow-right" size={16} />
      </button>
    </form>
  );
}

function WeekDay({
  data,
  date,
  today,
  categoryId,
}: {
  data: BoardData;
  date: string;
  today: string;
  categoryId?: string;
}) {
  const slots = getDaySlots(data, date).filter(
    ({ category }) => !categoryId || category.id === categoryId,
  );
  const isToday = date === today;
  const hasGap = slots.some(({ assignment }) => !assignment);

  return (
    <Link
      href={`/rota/${date}`}
      className={`panel board-week-day${isToday ? " is-today" : ""}`}
      aria-current={isToday ? "date" : undefined}
    >
      <div className={`board-weekday-head${isWeekend(date) ? " is-weekend" : ""}`}>
        <BoardDate date={date} />
        {isToday && <span className="board-today-tag">今日</span>}
      </div>
      {slots.length === 0 && <span className="muted board-week-none">対象の当番なし</span>}
      {slots.map(({ category, person }) => (
        <div className={`board-week-slot${person ? "" : " is-gap"}`} key={category.id}>
          <span className="board-week-category">{category.name}</span>
          <strong>{person?.name ?? "未割当"}</strong>
          <span className="board-tabular board-week-hours">{dutyHours(category)}</span>
        </div>
      ))}
      <div className={`board-weekday-foot${hasGap ? " is-gap" : ""}`}>
        詳細 <Icon name="arrow-right" size={15} />
      </div>
    </Link>
  );
}
