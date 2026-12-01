"use client";

import Link from "next/link";
import { useBoard } from "@/components/board-provider";
import { Icon } from "@/components/icon";
import { getCoverage } from "@/lib/coverage";
import { jstTime } from "@/lib/dates";
import { getActiveSlots, getDaySlots } from "@/lib/rota";
import type { BoardData, DutySlot } from "@/lib/types";
import {
  BoardDate,
  BoardLoading,
  dutyHours,
  GapLinks,
  HistoryList,
  SlotStatus,
} from "./board-parts";

export function HomeBoard() {
  const { data, now, today } = useBoard();

  return (
    <>
      <header className="page-heading board-home-heading">
        <div>
          <p className="eyebrow">オンコール当番ボード</p>
          <h1>今日のオンコール</h1>
          <p>夜間・休日の当番と、対応が必要な日を確認できます。</p>
        </div>
        {now && today && (
          <div className="board-clock">
            <Icon name="clock" size={20} />
            <div>
              <span>日本時間</span>
              <time className="board-tabular" dateTime={now.toISOString()}>
                {today} <strong>{jstTime(now)}</strong>
              </time>
            </div>
          </div>
        )}
      </header>
      {data && now && today ? (
        <HomeContent now={now} today={today} data={data} />
      ) : (
        <BoardLoading unavailable={Boolean(now)} />
      )}
    </>
  );
}

function HomeContent({ data, now, today }: { data: BoardData; now: Date; today: string }) {
  const todaySlots = getDaySlots(data, today);
  const activeSlots = getActiveSlots(data, today, jstTime(now));
  const coverage = getCoverage(data, today);
  const percent = coverage.total ? Math.round((coverage.assigned / coverage.total) * 100) : 0;

  return (
    <div className="board-home-grid">
      <section className="panel board-today">
        <div className="board-section-head">
          <div>
            <p className="eyebrow">
              <BoardDate date={today} />
            </p>
            <h2>今日・今夜の当番</h2>
          </div>
          <div className="board-hero-icon">
            <Icon name="moon" size={23} />
          </div>
        </div>
        {activeSlots.length > 0 && (
          <div className="board-active">
            <span className="board-active-label">現在の当番</span>
            <ul>
              {activeSlots.map((slot) => (
                <li key={`${slot.date}-${slot.category.id}`}>
                  {slot.date !== today && "前日からの"}
                  {slot.category.name} · {slot.person?.name ?? "未割当"}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="board-today-slots">
          {todaySlots.length === 0 ? (
            <p className="muted board-empty">今日の対象となる当番区分はありません。</p>
          ) : (
            todaySlots.map((slot) => <TodaySlot key={slot.category.id} slot={slot} />)
          )}
        </div>
        <Link href={`/rota/${today}`} className="button primary">
          今日の当番を開く <Icon name="arrow-right" size={17} />
        </Link>
      </section>

      <section className="panel board-coverage-card">
        <div className="board-section-head">
          <div>
            <p className="eyebrow">今日から7日間</p>
            <h2>カバレッジ</h2>
          </div>
          <div className="board-coverage-icon">
            <Icon name="shield" size={22} />
          </div>
        </div>
        <p className="board-coverage-value board-tabular">
          <strong>{coverage.assigned}</strong>
          <span> / {coverage.total} 枠</span>
        </p>
        <progress max={100} value={percent} aria-label="当番の割当率" />
        <div className="board-coverage-metrics">
          <span>
            <strong className="board-attention">{coverage.gaps.length} 枠</strong> 未割当
          </span>
          <span>
            <strong>{new Set(coverage.streaks.map(({ person }) => person.id)).size} 人</strong>{" "}
            連続当番
          </span>
        </div>
        <Link href="/coverage" className="button">
          カバレッジを見る <Icon name="arrow-right" size={17} />
        </Link>
      </section>

      <section className="panel board-gaps">
        <div className="board-section-head">
          <div>
            <h2>未割当の当番</h2>
            <p className="muted">今日から7日間</p>
          </div>
          {coverage.gaps.length > 0 && (
            <span className="board-count">{coverage.gaps.length} 枠</span>
          )}
        </div>
        <GapLinks slots={coverage.gaps} />
      </section>

      <section className="panel board-recent">
        <div className="board-section-head">
          <div>
            <h2>最近の交代・代理</h2>
            <p className="muted">理由と変更日時</p>
          </div>
        </div>
        <HistoryList records={data.history.slice(0, 3)} categories={data.categories} withDutyDate />
      </section>
    </div>
  );
}

function TodaySlot({ slot }: { slot: DutySlot }) {
  return (
    <div className={`board-today-slot${slot.person ? "" : " board-today-slot-gap"}`}>
      <div>
        <span className="board-slot-category">{slot.category.name}</span>
        <span className="muted board-tabular">{dutyHours(slot.category)}</span>
      </div>
      <div>
        <strong>{slot.person?.name ?? "担当者なし"}</strong>
        <SlotStatus assigned={Boolean(slot.person)} />
      </div>
    </div>
  );
}
