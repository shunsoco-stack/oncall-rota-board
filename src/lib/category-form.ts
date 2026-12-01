import type { DutyCategory } from "@/lib/types";

export type CategoryFormValues = {
  name: string;
  days: DutyCategory["days"];
  startTime: string;
  endTime: string;
};

export function categoryFormFrom(category?: DutyCategory): CategoryFormValues {
  return {
    name: category?.name ?? "",
    days: category?.days ?? "all",
    startTime: category?.startTime ?? "18:00",
    endTime: category?.endTime ?? "09:00",
  };
}

export function categoryFormsEqual(left: CategoryFormValues, right: CategoryFormValues): boolean {
  return (
    left.name === right.name &&
    left.days === right.days &&
    left.startTime === right.startTime &&
    left.endTime === right.endTime
  );
}

const FIELD_KEYS = ["name", "days", "startTime", "endTime"] as const;

export function mergeCategoryForm(
  baseline: CategoryFormValues,
  local: CategoryFormValues,
  stored: CategoryFormValues,
): { form: CategoryFormValues; conflicts: Array<(typeof FIELD_KEYS)[number]> } {
  const form: CategoryFormValues = { ...local };
  const conflicts: Array<(typeof FIELD_KEYS)[number]> = [];

  for (const key of FIELD_KEYS) {
    const edited = local[key] !== baseline[key];
    const remoteChanged = stored[key] !== baseline[key];

    if (!edited) {
      if (key === "days") {
        form.days = stored.days;
      } else if (key === "name") {
        form.name = stored.name;
      } else if (key === "startTime") {
        form.startTime = stored.startTime;
      } else {
        form.endTime = stored.endTime;
      }
    } else if (remoteChanged && local[key] !== stored[key]) {
      conflicts.push(key);
    }
  }

  return { form, conflicts };
}
