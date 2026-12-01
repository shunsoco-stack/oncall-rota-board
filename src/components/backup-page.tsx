"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { useBoard } from "@/components/board-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { exportBackup, parseBackup } from "@/lib/backup";
import { exportCsv } from "@/lib/csv";
import { createSeed } from "@/lib/seed";
import type { BoardData } from "@/lib/types";

type PendingAction = { kind: "restore"; board: BoardData } | { kind: "reset" };

function download(file: { filename: string; content: string }, type: string) {
  const url = URL.createObjectURL(new Blob([file.content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = file.filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function BackupPage() {
  const { data, now, replace } = useBoard();
  const reading = useRef(false);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [notice, setNotice] = useState<{ text: string; error?: boolean } | null>(null);

  async function readBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || reading.current) return;

    reading.current = true;
    setNotice(null);
    try {
      const result = parseBackup(await file.text(), new Date());
      if (result.ok) setPending({ kind: "restore", board: result.board });
      else setNotice({ text: result.message, error: true });
    } catch {
      setNotice({ text: "ファイルを読み込めませんでした。", error: true });
    } finally {
      reading.current = false;
    }
  }

  function applyAction() {
    if (!pending) return;
    try {
      replace(pending.kind === "restore" ? pending.board : createSeed(new Date()));
      setNotice({
        text:
          pending.kind === "restore" ? "バックアップを復元しました。" : "既定データに戻しました。",
      });
    } catch (error) {
      setNotice({
        text: error instanceof Error ? error.message : "データを保存できませんでした。",
        error: true,
      });
    } finally {
      setPending(null);
    }
  }

  return (
    <>
      <header className="page-heading">
        <h1>バックアップ</h1>
        <p>端末の当番データを書き出し、別の端末でも復元できます。</p>
      </header>

      {notice && (
        <p
          className={notice.error ? "notice" : "notice success"}
          role={notice.error ? "alert" : "status"}
        >
          {notice.text}
        </p>
      )}

      <div className="secondary-columns">
        <section className="panel secondary-panel">
          <h2>書き出し</h2>
          <p>CSVには当番枠、JSONにはメンバー・当番・交代履歴が入ります。</p>
          <div className="actions secondary-actions">
            <button
              type="button"
              className="button"
              disabled={!data}
              onClick={() => data && download(exportCsv(data), "text/csv;charset=utf-8")}
            >
              当番表をCSVで保存
            </button>
            <button
              type="button"
              className="button primary"
              disabled={!data}
              onClick={() => data && download(exportBackup(data), "application/json;charset=utf-8")}
            >
              バックアップを保存（JSON）
            </button>
          </div>
        </section>

        <section className="panel secondary-panel">
          <h2>読み込み</h2>
          <p>同じボードで保存したJSONファイルから、端末のデータを復元します。</p>
          <div className="file-control">
            <input
              className="sr-only"
              type="file"
              id="backup-file"
              accept=".json,application/json"
              onChange={readBackup}
              disabled={!now}
            />
            <label className="button" htmlFor="backup-file">
              バックアップを読み込む（JSON）
            </label>
          </div>
        </section>
      </div>

      <section className="panel secondary-panel">
        <h2>既定データに戻す</h2>
        <p>現在のボードを、日本時間の今日を起点にした架空のデモデータに置き換えます。</p>
        <div className="actions secondary-actions">
          <button
            type="button"
            className="button danger"
            disabled={!now}
            onClick={() => {
              setNotice(null);
              setPending({ kind: "reset" });
            }}
          >
            既定データに戻す
          </button>
        </div>
      </section>

      {pending && (
        <ConfirmDialog
          title={
            pending.kind === "restore"
              ? "バックアップを読み込みますか？"
              : "既定データに戻しますか？"
          }
          description={
            pending.kind === "restore"
              ? "ボードのデータを選んだJSONファイルの内容で置き換えます。"
              : "ボードのデータを架空のデモデータで置き換えます。"
          }
          confirmLabel={pending.kind === "restore" ? "復元する" : "既定データに戻す"}
          onCancel={() => setPending(null)}
          onConfirm={applyAction}
        />
      )}
    </>
  );
}
