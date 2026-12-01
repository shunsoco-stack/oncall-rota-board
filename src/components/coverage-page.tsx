"use client";

import Link from "next/link";
import { useBoard } from "@/components/board-provider";
import { getCoverage } from "@/lib/coverage";
import { addDays, formatDate } from "@/lib/dates";

export function CoveragePage() {
  const { data, today } = useBoard();
  const coverage = data && today ? getCoverage(data, today) : null;

  return (
    <>
      <header className="page-heading">
        <h1>カバレッジ</h1>
        <p>
          {today
            ? "対象期間 " +
              formatDate(today) +
              "〜" +
              formatDate(addDays(today, 6)) +
              "（日本時間）"
            : "今日から7日間の当番を確認します。"}
        </p>
      </header>

      {coverage && (
        <section
          className="panel secondary-panel coverage-overview"
          aria-labelledby="coverage-overview-title"
        >
          <div className="section-heading">
            <h2 id="coverage-overview-title">当番の充足状況</h2>
            <span className={coverage.gaps.length > 0 ? "pill warning" : "pill good"}>
              {coverage.gaps.length > 0 ? "未割当 " + coverage.gaps.length + "枠" : "全枠割当済み"}
            </span>
          </div>
          <p>
            <strong>{coverage.assigned}</strong> / {coverage.total} 枠
          </p>
          {coverage.total > 0 && (
            <progress
              value={coverage.assigned}
              max={coverage.total}
              aria-label="当番の割当済み枠数"
            />
          )}
        </section>
      )}

      <div className="secondary-columns">
        <section className="panel secondary-panel" aria-labelledby="coverage-gaps-title">
          <div className="section-heading">
            <h2 id="coverage-gaps-title">未割当の枠</h2>
          </div>
          {coverage && coverage.gaps.length ? (
            <ul className="secondary-list">
              {coverage.gaps.map(({ date, category }) => (
                <li key={date + category.id} className="secondary-row">
                  <div>
                    <strong>{formatDate(date)}</strong>
                    <p>
                      {category.name} · {category.startTime}〜{category.endTime}
                    </p>
                  </div>
                  <Link
                    className="button"
                    href={"/rota/" + date}
                    aria-label={formatDate(date) + "の" + category.name + "を割り当てる"}
                  >
                    割り当て
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-row">
              {coverage ? "未割当の枠はありません。" : "当番情報は準備ができると表示されます。"}
            </p>
          )}
        </section>

        <section className="panel secondary-panel" aria-labelledby="coverage-streaks-title">
          <div className="section-heading">
            <h2 id="coverage-streaks-title">連続当番</h2>
          </div>
          {coverage && coverage.streaks.length ? (
            <ul className="secondary-list">
              {coverage.streaks.map(({ person, startDate, endDate, days }) => (
                <li key={person.id + startDate} className="secondary-row">
                  <div>
                    <strong>{person.name}</strong>
                    <p>
                      {formatDate(startDate)}〜{formatDate(endDate)}
                    </p>
                  </div>
                  <span className="pill warning">{days}日連続</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-row">
              {coverage
                ? "対象期間にかかる連続当番はありません。"
                : "当番情報は準備ができると表示されます。"}
            </p>
          )}
        </section>
      </div>
    </>
  );
}
