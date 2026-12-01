import type { Metadata } from "next";
import { PeoplePage } from "@/components/people-page";
import "../secondary.css";

export const metadata: Metadata = { title: "メンバー" };

export default function Page() {
  return <PeoplePage />;
}
