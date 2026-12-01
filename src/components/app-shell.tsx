"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { jstTime } from "@/lib/dates";
import { useBoard } from "./board-provider";
import { Icon } from "./icon";

const navigation = [
  { href: "/", icon: "home", desktop: "ホーム", mobile: "ホーム" },
  { href: "/rota", icon: "calendar", desktop: "当番表", mobile: "当番表" },
  { href: "/people", icon: "users", desktop: "メンバー", mobile: "メンバー" },
  { href: "/coverage", icon: "shield", desktop: "カバレッジ", mobile: "カバー" },
  { href: "/backup", icon: "archive", desktop: "バックアップ", mobile: "保存" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data, now, storageMessage } = useBoard();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" href="/" aria-label="夜間休日オンコール当番ボード ホーム">
          <span className="brand-mark">
            <Icon name="moon" size={22} />
          </span>
          <span>
            <strong>オンコール</strong>
            <span className="brand-subtitle">当番ボード</span>
          </span>
        </Link>
        <nav className="navigation" aria-label="メインメニュー">
          {navigation.map(({ href, icon, desktop, mobile }) => {
            const active = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined}>
                <Icon name={icon} size={20} />
                <span className="desktop-label">{desktop}</span>
                <span className="mobile-label">{mobile}</span>
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-foot">
          <Link
            href="/about"
            className="about-link"
            aria-current={pathname === "/about" ? "page" : undefined}
          >
            <Icon name="info" size={18} />
            このデモについて
          </Link>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div>
            <Link href="/" className="mobile-brand">
              <span className="brand-mark">
                <Icon name="moon" size={17} />
              </span>
              <strong>オンコール当番ボード</strong>
            </Link>
            <div className="site-name">{data?.organization ?? "夜間休日オンコール当番ボード"}</div>
          </div>
          <div className="topbar-meta">
            {now && (
              <time className="clock" dateTime={now.toISOString()}>
                <Icon name="clock" size={16} />
                <span>{jstTime(now)} JST</span>
              </time>
            )}
            <Link
              href="/about"
              className="mobile-about"
              aria-label="このデモについて"
              aria-current={pathname === "/about" ? "page" : undefined}
            >
              <Icon name="info" size={20} />
            </Link>
          </div>
        </header>
        <main className="main-content" id="main-content">
          {storageMessage && (
            <div className="storage-notice" role="alert">
              <Icon name="alert" size={19} />
              <span>{storageMessage}</span>
              {pathname !== "/backup" && <Link href="/backup">バックアップを開く</Link>}
            </div>
          )}
          <p className="demo-note">
            <Icon name="info" size={15} />
            デモ用の架空データです
          </p>
          {children}
        </main>
      </div>
    </div>
  );
}
