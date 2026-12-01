import { MAX_NAME_LENGTH, MAX_NOTE_LENGTH } from "./types";
import type { BoardData, Person } from "./types";

export function savePerson(data: BoardData, person: Person): BoardData {
  const name = person.name.trim();
  const note = person.note.trim();

  if (!person.id.trim()) {
    throw new Error("メンバーを識別できませんでした。");
  }

  if (!name || name.length > MAX_NAME_LENGTH) {
    throw new Error(`名前を1〜${MAX_NAME_LENGTH}文字で入力してください。`);
  }

  if (note.length > MAX_NOTE_LENGTH) {
    throw new Error(`メモは${MAX_NOTE_LENGTH}文字以内で入力してください。`);
  }

  if (data.people.some((entry) => entry.id !== person.id && entry.name === name)) {
    throw new Error("同じ名前のメンバーがいます。区別できる名前を入力してください。");
  }

  const updated = { ...person, name, note };
  const exists = data.people.some((entry) => entry.id === person.id);
  const people = exists
    ? data.people.map((entry) => (entry.id === person.id ? updated : entry))
    : [...data.people, updated];

  return { ...data, people };
}

export function deletePerson(data: BoardData, id: string): BoardData {
  if (!data.people.some((person) => person.id === id)) {
    throw new Error("メンバーが見つかりません。");
  }

  const assigned = data.assignments.filter((entry) => entry.personId === id).length;
  if (assigned > 0) {
    throw new Error(
      `担当が${assigned}枠残っています。当番表で交代するか割り当てを解除してください。`,
    );
  }

  return { ...data, people: data.people.filter((person) => person.id !== id) };
}
