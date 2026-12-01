"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useBoard } from "@/components/board-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { deletePerson, savePerson } from "@/lib/people";
import type { Person } from "@/lib/types";

const emptyPerson: Person = { id: "", name: "", note: "", holidayAvailable: true };

export function PeoplePage() {
  const { data, update } = useBoard();
  const [draft, setDraft] = useState<Person | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Person | null>(null);
  const [notice, setNotice] = useState<{ text: string; error?: boolean; rota?: boolean } | null>(
    null,
  );

  function edit(person: Person) {
    setDraft(person);
    setNotice(null);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;

    try {
      const person = { ...draft, id: draft.id || crypto.randomUUID() };
      update((current) => savePerson(current, person));
      setDraft(null);
      setNotice({ text: "メンバーを保存しました。" });
    } catch (error) {
      setNotice({
        text: error instanceof Error ? error.message : "保存できませんでした。",
        error: true,
      });
    }
  }

  function requestDelete(person: Person) {
    const assignments = data?.assignments.filter(({ personId }) => personId === person.id) ?? [];
    if (assignments.length > 0) {
      setNotice({
        text:
          person.name +
          "さんに割り当てが" +
          assignments.length +
          "件残っています。交代または解除してから削除してください。",
        error: true,
        rota: true,
      });
      return;
    }

    setNotice(null);
    setPendingDelete(person);
  }

  function confirmDelete() {
    if (!pendingDelete) return;

    try {
      update((current) => deletePerson(current, pendingDelete.id));
      if (draft?.id === pendingDelete.id) setDraft(null);
      setNotice({ text: pendingDelete.name + "さんを削除しました。" });
    } catch (error) {
      setNotice({
        text: error instanceof Error ? error.message : "削除できませんでした。",
        error: true,
      });
    } finally {
      setPendingDelete(null);
    }
  }

  return (
    <>
      <header className="page-heading secondary-heading">
        <div>
          <h1>メンバー</h1>
          <p>当番を担当するメンバーの休日対応とメモを管理します。</p>
        </div>
        <button
          type="button"
          className="button primary"
          onClick={() => edit(emptyPerson)}
          disabled={!data}
        >
          メンバーを追加
        </button>
      </header>

      {notice && (
        <div
          className={notice.error ? "notice" : "notice success"}
          role={notice.error ? "alert" : "status"}
        >
          <span>{notice.text}</span> {notice.rota && <Link href="/rota">当番カレンダーを開く</Link>}
        </div>
      )}

      {draft && (
        <section className="panel secondary-panel" aria-labelledby="member-form-title">
          <h2 id="member-form-title">{draft.id ? "メンバーを編集" : "メンバーを追加"}</h2>
          <form className="secondary-form" onSubmit={save}>
            <label className="field">
              <span>表示名</span>
              <input
                value={draft.name}
                onChange={(event) => setDraft({ ...draft, name: event.currentTarget.value })}
                required
                maxLength={40}
              />
            </label>
            <label className="check-field">
              <input
                type="checkbox"
                checked={draft.holidayAvailable}
                onChange={(event) =>
                  setDraft({ ...draft, holidayAvailable: event.currentTarget.checked })
                }
              />
              休日対応可
            </label>
            <label className="field">
              <span>メモ</span>
              <textarea
                rows={3}
                value={draft.note}
                maxLength={160}
                onChange={(event) => setDraft({ ...draft, note: event.currentTarget.value })}
              />
            </label>
            <div className="actions secondary-actions">
              <button className="button" type="button" onClick={() => setDraft(null)}>
                キャンセル
              </button>
              <button className="button primary" type="submit">
                保存する
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="panel secondary-panel" aria-labelledby="member-list-title">
        <div className="section-heading">
          <h2 id="member-list-title">メンバー一覧</h2>
          {data && <span className="pill">{data.people.length}人</span>}
        </div>
        {data?.people.length ? (
          <ul className="secondary-list">
            {data.people.map((person) => (
              <li key={person.id} className="secondary-row">
                <div className="member-info">
                  <span className="member-avatar" aria-hidden="true">
                    {Array.from(person.name).slice(0, 2).join("")}
                  </span>
                  <div>
                    <div className="member-name">
                      <strong>{person.name}</strong>
                      <span className={person.holidayAvailable ? "pill good" : "pill"}>
                        {person.holidayAvailable ? "休日対応可" : "休日対応不可"}
                      </span>
                    </div>
                    {person.note && <p>{person.note}</p>}
                  </div>
                </div>
                <div className="actions secondary-actions">
                  <button
                    className="button"
                    type="button"
                    onClick={() => edit(person)}
                    aria-label={person.name + "を編集"}
                  >
                    編集
                  </button>
                  <button
                    className="button danger"
                    type="button"
                    onClick={() => requestDelete(person)}
                    aria-label={person.name + "を削除"}
                  >
                    削除
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty-row">
            {data ? "メンバーがいません。" : "メンバー情報は準備ができると表示されます。"}
          </p>
        )}
      </section>

      {pendingDelete && (
        <ConfirmDialog
          title="メンバーを削除しますか？"
          description={
            pendingDelete.name +
            "さんをメンバー一覧から削除します。過去の交代履歴には表示名が残ります。"
          }
          confirmLabel="削除する"
          onCancel={() => setPendingDelete(null)}
          onConfirm={confirmDelete}
        />
      )}
    </>
  );
}
