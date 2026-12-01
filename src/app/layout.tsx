import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { BoardProvider } from "@/components/board-provider";
import { ServiceWorker } from "@/components/service-worker";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "夜間休日オンコール当番ボード",
    template: "%s | 夜間休日オンコール当番ボード",
  },
  description: "夜間と休日のオンコール当番、交代、カバレッジを確認できるデモボード。",
  applicationName: "オンコール当番ボード",
};

export const viewport: Viewport = { themeColor: "#0b111d" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja">
      <body>
        <BoardProvider>
          <AppShell>{children}</AppShell>
        </BoardProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
