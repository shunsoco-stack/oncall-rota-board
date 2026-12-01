import { isBoardData } from "./backup";
import { createSeed } from "./seed";
import type { BoardData } from "./types";

export const STORAGE_KEY = "orb:v1";
export const RECOVERY_KEY = "orb:v1:recovery";

type StorageAccess = Pick<Storage, "getItem" | "setItem">;

export type LoadBoardResult =
  | { status: "ready"; board: BoardData; message: null }
  | { status: "corrupt" | "unavailable"; board: null; message: string };

export type SaveBoardResult = { ok: true } | { ok: false; message: string };

const corruptMessage = "保存データを読み込めません。元のコピーは端末に保管されています。";
const unavailableMessage =
  "端末の保存領域にアクセスできません。ブラウザーの設定を確認してください。";

function readStoredBoard(raw: string): BoardData | null {
  try {
    const value: unknown = JSON.parse(raw);
    return isBoardData(value) ? value : null;
  } catch {
    return null;
  }
}

export function loadBoard(storage: StorageAccess, now = new Date()): LoadBoardResult {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) {
      const board = createSeed(now);
      storage.setItem(STORAGE_KEY, JSON.stringify(board));
      return { status: "ready", board, message: null };
    }

    const board = readStoredBoard(raw);
    return board
      ? { status: "ready", board, message: null }
      : { status: "corrupt", board: null, message: corruptMessage };
  } catch {
    return { status: "unavailable", board: null, message: unavailableMessage };
  }
}

function preserveRawCopy(storage: StorageAccess, raw: string) {
  const previous = storage.getItem(RECOVERY_KEY);
  const recovered: unknown = previous === null ? [] : JSON.parse(previous);
  if (!Array.isArray(recovered) || !recovered.every((copy) => typeof copy === "string")) {
    throw new Error("Invalid recovery copies");
  }
  if (!recovered.includes(raw)) {
    storage.setItem(RECOVERY_KEY, JSON.stringify([...recovered, raw]));
  }
}

export function saveBoard(
  storage: StorageAccess,
  board: BoardData,
  { replaceCorrupt = false }: { replaceCorrupt?: boolean } = {},
): SaveBoardResult {
  if (!isBoardData(board)) {
    return { ok: false, message: "データの形式を検証できなかったため、保存を中止しました。" };
  }

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw !== null && !readStoredBoard(raw)) {
      if (!replaceCorrupt) return { ok: false, message: corruptMessage };
      preserveRawCopy(storage, raw);
    }

    storage.setItem(STORAGE_KEY, JSON.stringify(board));
    return { ok: true };
  } catch {
    return {
      ok: false,
      message: "端末に保存できませんでした。保存領域の設定と空き容量を確認してください。",
    };
  }
}
