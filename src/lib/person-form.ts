import type { Person } from "@/lib/types";

export type PersonFormValues = {
  name: string;
  note: string;
  holidayAvailable: boolean;
};

export function personFormFrom(
  person?: Pick<Person, "name" | "note" | "holidayAvailable">,
): PersonFormValues {
  return {
    name: person?.name ?? "",
    note: person?.note ?? "",
    holidayAvailable: person?.holidayAvailable ?? true,
  };
}

export function personFormsEqual(left: PersonFormValues, right: PersonFormValues): boolean {
  return (
    left.name === right.name &&
    left.note === right.note &&
    left.holidayAvailable === right.holidayAvailable
  );
}

const FIELD_KEYS = ["name", "note", "holidayAvailable"] as const;

export function mergePersonForm(
  baseline: PersonFormValues,
  local: PersonFormValues,
  stored: PersonFormValues,
): { form: PersonFormValues; conflicts: Array<(typeof FIELD_KEYS)[number]> } {
  const form: PersonFormValues = { ...local };
  const conflicts: Array<(typeof FIELD_KEYS)[number]> = [];

  for (const key of FIELD_KEYS) {
    const edited = local[key] !== baseline[key];
    const remoteChanged = stored[key] !== baseline[key];

    if (!edited) {
      if (key === "name") {
        form.name = stored.name;
      } else if (key === "note") {
        form.note = stored.note;
      } else {
        form.holidayAvailable = stored.holidayAvailable;
      }
    } else if (remoteChanged && local[key] !== stored[key]) {
      conflicts.push(key);
    }
  }

  return { form, conflicts };
}

export function canSaveEditedPerson(id: string, people: Array<Pick<Person, "id">>): boolean {
  if (!id) {
    return true;
  }

  return people.some((person) => person.id === id);
}
