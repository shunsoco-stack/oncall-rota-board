"use client";

import { useState, type FormEvent } from "react";
import { useBoard } from "@/components/board-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Icon } from "@/components/icon";
import { deleteCategory, saveCategory } from "@/lib/rota";
import type { BoardData, DutyCategory } from "@/lib/types";

export function CategoryEditor({ data }: { data: BoardData }) {
  const [id, setId] = useState(data.categories[0]?.id ?? "");
  const category = data.categories.find((entry) => entry.id === id);

  return (
    <details className="panel board-category-editor">
      <summary>
        <Icon name="edit" size={18} />
        <span>当番区分を編集</span>
        <span className="board-category-toggle" aria-hidden="true" />
      </summary>
      <div className="board-category-content">
        <label className="field">
          <span>編集する区分</span>
          <select value={category?.id ?? ""} onChange={(event) => setId(event.target.value)}>
            {data.categories.map((entry) => (
              <option value={entry.id} key={entry.id}>
                {entry.name}
              </option>
            ))}
            <option value="">新しい区分を追加</option>
          </select>
        </label>
        <CategoryFields key={category?.id ?? ""} category={category} onSelect={setId} />
      </div>
    </details>
  );
}

function CategoryFields({
  category,
  onSelect,
}: {
  category?: DutyCategory;
  onSelect: (id: string) => void;
}) {
  const { update } = useBoard();
  const [name, setName] = useState(category?.name ?? "");
  const [days, setDays] = useState<DutyCategory["days"]>(category?.days ?? "all");
  const [startTime, setStartTime] = useState(category?.startTime ?? "18:00");
  const [endTime, setEndTime] = useState(category?.endTime ?? "09:00");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    try {
      const id = category?.id ?? `category-${crypto.randomUUID()}`;
      update((data) => saveCategory(data, { id, name, days, startTime, endTime }));
      if (category) {
        setMessage("当番区分を保存しました。");
      } else {
        onSelect(id);
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "当番区分を保存できませんでした。");
    }
  }

  function remove() {
    if (!category) {
      return;
    }

    setConfirming(false);
    setError("");
    setMessage("");

    try {
      update((data) => deleteCategory(data, category.id));
      onSelect("");
    } catch (error) {
      setError(error instanceof Error ? error.message : "当番区分を削除できませんでした。");
    }
  }

  return (
    <form className="board-edit-form" onSubmit={save}>
      <div className="board-form-grid">
        <label className="field">
          <span>区分名</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            maxLength={32}
            placeholder="例：夜間当番"
          />
        </label>
        <label className="field">
          <span>対象日</span>
          <select
            value={days}
            onChange={(event) => setDays(event.target.value === "weekends" ? "weekends" : "all")}
          >
            <option value="all">毎日</option>
            <option value="weekends">土・日のみ</option>
          </select>
        </label>
        <label className="field">
          <span>開始時刻</span>
          <input
            type="time"
            value={startTime}
            onChange={(event) => setStartTime(event.target.value)}
            required
          />
        </label>
        <label className="field">
          <span>終了時刻</span>
          <input
            type="time"
            value={endTime}
            onChange={(event) => setEndTime(event.target.value)}
            required
          />
        </label>
      </div>
      <p className="muted">終了が開始より早い場合は、翌日の終了時刻として扱います。</p>
      {error && (
        <p className="board-error" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="board-positive" role="status">
          {message}
        </p>
      )}
      <div className="board-form-actions">
        <button type="submit" className="button primary">
          {category ? "区分を保存" : "区分を追加"}
        </button>
        {category && (
          <button type="button" className="button danger" onClick={() => setConfirming(true)}>
            <Icon name="trash" size={17} /> 区分を削除
          </button>
        )}
      </div>
      {confirming && category && (
        <ConfirmDialog
          title="当番区分を削除しますか？"
          description={`「${category.name}」を当番区分から削除します。割当や履歴がある区分は削除できません。`}
          confirmLabel="区分を削除"
          onCancel={() => setConfirming(false)}
          onConfirm={remove}
        />
      )}
    </form>
  );
}
