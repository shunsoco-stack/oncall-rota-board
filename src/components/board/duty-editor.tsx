"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useBoard } from "@/components/board-provider";
import { Icon } from "@/components/icon";
import { assignDuty, getAssignmentWarnings, transferDuty } from "@/lib/rota";
import type { BoardData, ChangeRecord, DutySlot } from "@/lib/types";

export function DutyEditor({
  data,
  slot,
  today,
  onCancel,
  onSaved,
}: {
  data: BoardData;
  slot: DutySlot;
  today: string;
  onCancel: () => void;
  onSaved: (message: string) => void;
}) {
  const { update } = useBoard();
  const firstSelect = useRef<HTMLSelectElement>(null);
  const [personId, setPersonId] = useState("");
  const [kind, setKind] = useState<ChangeRecord["kind"]>("swap");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const isAssigned = Boolean(slot.assignment);
  const warnings = personId
    ? getAssignmentWarnings(data, slot.date, slot.category.id, personId)
    : [];
  const action = kind === "substitute" ? "当日代理" : "交代";
  const showMethod = isAssigned && slot.date === today;

  useEffect(() => {
    firstSelect.current?.focus();
  }, []);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    try {
      if (isAssigned) {
        const recordedAt = new Date();
        update((board) =>
          transferDuty(
            board,
            { date: slot.date, categoryId: slot.category.id, personId, kind, reason },
            recordedAt,
          ),
        );
        onSaved(`${action}を記録しました。`);
      } else {
        update((board) => assignDuty(board, slot.date, slot.category.id, personId));
        onSaved("担当者を割り当てました。");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "当番を保存できませんでした。");
    }
  }

  return (
    <form onSubmit={save} className="board-edit-form board-duty-form">
      {showMethod && (
        <label className="field">
          <span>変更方法</span>
          <select
            ref={firstSelect}
            value={kind}
            onChange={(event) =>
              setKind(event.target.value === "substitute" ? "substitute" : "swap")
            }
          >
            <option value="swap">交代</option>
            <option value="substitute">当日代理</option>
          </select>
        </label>
      )}
      <label className="field">
        <span>{isAssigned ? `${action}先の担当者` : "担当者"}</span>
        <select
          ref={showMethod ? undefined : firstSelect}
          value={personId}
          onChange={(event) => setPersonId(event.target.value)}
          required
        >
          <option value="">メンバーを選ぶ</option>
          {data.people
            .filter(({ id }) => id !== slot.person?.id)
            .map((person) => (
              <option value={person.id} key={person.id}>
                {person.name}
              </option>
            ))}
        </select>
      </label>
      {warnings.length > 0 && (
        <div className="board-warning" role="status">
          <strong>
            <Icon name="alert" size={17} /> 割当の確認
          </strong>
          <ul>
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}
      {isAssigned && (
        <label className="field">
          <span>{action}の理由</span>
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={3}
            required
            maxLength={160}
            placeholder="例：予定変更のため本人と引き継ぎ済み"
          />
        </label>
      )}
      {error && (
        <p className="board-error" role="alert">
          {error}
        </p>
      )}
      <div className="board-form-actions">
        <button
          className="button primary"
          type="submit"
          disabled={!personId || (isAssigned && reason.trim() === "")}
        >
          {isAssigned ? `${action}を記録` : "割り当てを保存"}
        </button>
        <button className="button" type="button" onClick={onCancel}>
          キャンセル
        </button>
      </div>
    </form>
  );
}
