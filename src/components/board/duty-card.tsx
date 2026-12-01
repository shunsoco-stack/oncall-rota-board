"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useBoard } from "@/components/board-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Icon } from "@/components/icon";
import { assignDuty } from "@/lib/rota";
import type { BoardData, DutySlot } from "@/lib/types";
import { dutyHours, SlotStatus } from "./board-parts";
import { DutyEditor } from "./duty-editor";

export function DutyCard({
  data,
  slot,
  today,
}: {
  data: BoardData;
  slot: DutySlot;
  today: string;
}) {
  const { update } = useBoard();
  const editButton = useRef<HTMLButtonElement>(null);
  const restoreEditorFocus = useRef(false);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const { category, person, date } = slot;
  const canEdit = data.people.some(({ id }) => id !== person?.id);
  const editLabel = person
    ? today === date
      ? "交代・代理する"
      : "交代する"
    : "担当者を割り当てる";

  useEffect(() => {
    if (!editing && restoreEditorFocus.current) {
      editButton.current?.focus();
      restoreEditorFocus.current = false;
    }
  }, [editing]);

  function closeEditor() {
    restoreEditorFocus.current = true;
    setEditing(false);
  }

  function openEditor() {
    setStatus("");
    setError("");
    setEditing(true);
  }

  function clearDuty() {
    setConfirming(false);
    setStatus("");
    setError("");

    try {
      update((board) => assignDuty(board, date, category.id, null));
      setEditing(false);
      setStatus("割当を解除しました。");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "割当を解除できませんでした。");
    }
  }

  return (
    <article className={`panel board-duty${person ? "" : " is-gap"}`}>
      <div className="board-section-head">
        <div>
          <h2>{category.name}</h2>
          <p className="muted board-tabular">{dutyHours(category)}</p>
        </div>
        <SlotStatus assigned={Boolean(person)} />
      </div>
      <div className="board-duty-person">
        <div className="board-duty-avatar" aria-hidden="true">
          <Icon name="users" size={21} />
        </div>
        <div>
          <p className="muted">担当者</p>
          <strong>{person?.name ?? "担当者なし"}</strong>
          {person?.note && <p className="muted board-duty-note">{person.note}</p>}
        </div>
      </div>
      {editing && canEdit ? (
        <DutyEditor
          key={person?.id ?? "unassigned"}
          data={data}
          slot={slot}
          today={today}
          onCancel={closeEditor}
          onSaved={(message) => {
            closeEditor();
            setStatus(message);
          }}
        />
      ) : (
        <>
          {!canEdit && (
            <p className="muted">
              選べる担当者がいません。
              <Link href="/people" className="board-inline-link">
                メンバーを追加
              </Link>
            </p>
          )}
          <div className="board-form-actions">
            {canEdit && (
              <button
                type="button"
                className={`button${person ? "" : " primary"}`}
                onClick={openEditor}
                ref={editButton}
              >
                <Icon name={person ? "edit" : "plus"} size={17} /> {editLabel}
              </button>
            )}
            {person && (
              <button type="button" className="button" onClick={() => setConfirming(true)}>
                割当を解除
              </button>
            )}
          </div>
        </>
      )}
      {error && (
        <p className="board-error" role="alert">
          {error}
        </p>
      )}
      {status && (
        <p className="board-positive" role="status">
          {status}
        </p>
      )}
      {person && confirming && (
        <ConfirmDialog
          title="割当を解除しますか？"
          description={`「${category.name}」から ${person.name} さんの割当を外します。この当番は未割当になります。`}
          confirmLabel="割当を解除"
          onCancel={() => setConfirming(false)}
          onConfirm={clearDuty}
        />
      )}
    </article>
  );
}
