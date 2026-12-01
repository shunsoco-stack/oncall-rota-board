import type { Metadata } from "next";
import { WeekBoard } from "@/components/board/week-board";

export const metadata: Metadata = { title: "当番表" };

export default function RotaPage() {
  return <WeekBoard />;
}
