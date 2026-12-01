import type { Metadata } from "next";
import { BackupPage } from "@/components/backup-page";
import "../secondary.css";

export const metadata: Metadata = { title: "バックアップ" };

export default function Page() {
  return <BackupPage />;
}
