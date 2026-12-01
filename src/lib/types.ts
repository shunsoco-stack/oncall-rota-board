export type CategoryDays = "all" | "weekends";
export type ChangeKind = "swap" | "substitute";

export interface Person {
  id: string;
  name: string;
  note: string;
  holidayAvailable: boolean;
}

export interface DutyCategory {
  id: string;
  name: string;
  days: CategoryDays;
  startTime: string;
  endTime: string;
}

export interface Assignment {
  date: string;
  categoryId: string;
  personId: string;
}

export interface ChangeRecord {
  id: string;
  date: string;
  categoryId: string;
  fromPersonId: string;
  toPersonId: string;
  fromName: string;
  toName: string;
  kind: ChangeKind;
  reason: string;
  recordedAt: string;
}

export interface BoardData {
  version: 1;
  organization: string;
  people: Person[];
  categories: DutyCategory[];
  assignments: Assignment[];
  history: ChangeRecord[];
}

export interface DutySlot {
  date: string;
  category: DutyCategory;
  assignment: Assignment | null;
  person: Person | null;
}

export interface TransferInput {
  date: string;
  categoryId: string;
  personId: string;
  kind: ChangeKind;
  reason: string;
}

export interface CoverageStreak {
  person: Person;
  startDate: string;
  endDate: string;
  days: number;
}

export interface CoverageReport {
  gaps: DutySlot[];
  streaks: CoverageStreak[];
  total: number;
  assigned: number;
}

export const MAX_NAME_LENGTH = 40;
export const MAX_NOTE_LENGTH = 160;
export const MAX_REASON_LENGTH = 200;
