import { notFound } from "next/navigation";
import { DayBoard } from "@/components/board/day-board";
import { isDate } from "@/lib/dates";

export default async function RotaDatePage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;

  if (!isDate(date)) {
    notFound();
  }

  return <DayBoard key={date} date={date} />;
}
