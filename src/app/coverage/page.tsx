import type { Metadata } from "next";
import { CoveragePage } from "@/components/coverage-page";
import "../secondary.css";

export const metadata: Metadata = { title: "カバレッジ" };

export default function Page() {
  return <CoveragePage />;
}
