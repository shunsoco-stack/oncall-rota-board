"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { jstDate } from "@/lib/dates";
import { loadBoard, saveBoard, STORAGE_KEY } from "@/lib/storage";
import type { BoardData } from "@/lib/types";

interface BoardSnapshot {
  data: BoardData | null;
  storageMessage: string | null;
}

interface BoardContextValue extends BoardSnapshot {
  now: Date | null;
  today: string | null;
  update: (change: (data: BoardData) => BoardData) => void;
  replace: (data: BoardData) => void;
}

const BoardContext = createContext<BoardContextValue | null>(null);

const browserStorage = {
  getItem: (key: string) => window.localStorage.getItem(key),
  setItem: (key: string, value: string) => window.localStorage.setItem(key, value),
};

export function BoardProvider({ children }: { children: ReactNode }) {
  const [now, setNow] = useState<Date | null>(null);
  const [snapshot, setSnapshot] = useState<BoardSnapshot>({ data: null, storageMessage: null });

  useEffect(() => {
    function refresh() {
      const current = new Date();
      const result = loadBoard(browserStorage, current);
      setNow(current);
      setSnapshot({ data: result.board, storageMessage: result.message });
    }

    function handleStorage(event: StorageEvent) {
      if (event.key === STORAGE_KEY || event.key === null) {
        refresh();
      }
    }

    const initialTimer = window.setTimeout(refresh, 0);
    const clockTimer = window.setInterval(() => setNow(new Date()), 15_000);
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(clockTimer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  function commit(data: BoardData, replaceCorrupt: boolean) {
    const result = saveBoard(browserStorage, data, { replaceCorrupt });
    if (!result.ok) {
      const latest = loadBoard(browserStorage);
      setSnapshot({ data: latest.board, storageMessage: latest.message });
      throw new Error(result.message);
    }

    setSnapshot({ data, storageMessage: null });
  }

  function update(change: (data: BoardData) => BoardData) {
    const latest = loadBoard(browserStorage);
    if (latest.status !== "ready") {
      setSnapshot({ data: latest.board, storageMessage: latest.message });
      throw new Error(latest.message);
    }

    commit(change(latest.board), false);
  }

  function replace(data: BoardData) {
    commit(data, true);
  }

  const value = { ...snapshot, now, today: now ? jstDate(now) : null, update, replace };
  return <BoardContext.Provider value={value}>{children}</BoardContext.Provider>;
}

export function useBoard(): BoardContextValue {
  const board = useContext(BoardContext);
  if (!board) {
    throw new Error("ボードの読み込みに失敗しました。");
  }

  return board;
}
