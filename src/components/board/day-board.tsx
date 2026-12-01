"use client";

import Link from "next/link";
import { useBoard } from "@/components/board-provider";
import { Icon } from "@/components/icon";
import { addDays, formatDate } from "@/lib/dates";
import { getDaySlots } from "@/lib/rota";
import { BoardLoading, HistoryList } from "./board-parts";
import { DutyCard } from "./duty-card";

export function DayBoard({ date }: { date: string }) {
  const { data, today } = useBoard();
  const slots = data ? getDaySlots(data, date) : [];
  const previousDate = date === "0001-01-01" ? null : addDays(date, -1);
  const nextDate = date === "9999-12-31" ? null : addDays(date, 1);

  return (
    <>
      <Link href="/rota" className="board-back">
        <Icon name="chevron-left" size={18} /> 当番表に戻る
      </Link>
      <header className="page-heading board-day-heading">
        <div>
          <p className="eyebrow">{date === today ? "今日の当番" : "日別の当番"}</p>
          <h1>{formatDate(date)}</h1>
          <p>
            <time className="board-tabular" dateTime={date}>
              {date}
            </time>{" "}
            · 日本時間
          </p>
        </div>
        <nav className="board-day-navigation" aria-label="表示する日">
          {previousDate && (
            <Link href={`/rota/${previousDate}`} className="button">
              <Icon name="chevron-left" size={17} /> 前日
            </Link>
          )}
          {nextDate && (
            <Link href={`/rota/${nextDate}`} className="button">
              翌日 <Icon name="chevron-right" size={17} />
            </Link>
          )}
        </nav>
      </header>
      {data && today ? (
        <div className="board-stack">
          <section className="board-duty-grid" aria-label="当番の割当">
            {slots.map((slot) => (
              <DutyCard data={data} slot={slot} today={today} key={slot.category.id} />
            ))}
            {slots.length === 0 && (
              <div className="panel board-empty">
                <p>この日に対象となる当番区分はありません。</p>
                <Link href="/rota" className="button">
                  当番表で区分を確認
                </Link>
              </div>
            )}
          </section>
          <section className="panel board-day-history">
            <div className="board-section-head">
              <div>
                <h2>交代・代理の履歴</h2>
                <p className="muted">この日の当番に対する変更</p>
              </div>
            </div>
            <HistoryList
              records={data.history.filter((record) => record.date === date)}
              categories={data.categories}
            />
          </section>
        </div>
      ) : (
        <BoardLoading unavailable={Boolean(today)} />
      )}
    </>
  );
}
