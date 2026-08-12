"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ChevronDown, CircleDot, Globe2, Home, UserCircle } from "lucide-react";
import logo from "@/brand/assets/logo/v1.2-r1/logo-symbol-256-v1.2-r1.png";

const navItems = [
  { href: "/", label: "首页", description: "产品入口", match: ["/"] },
  { href: "/daily", label: "Today", description: "每日信号", match: ["/daily"] },
  { href: "/chart", label: "命盘", description: "基础结构", match: ["/chart"] },
];

const accountMatches = ["/account", "/login", "/register", "/forgot-password", "/reset-password", "/recover-account"];

export function TopNav() {
  const pathname = usePathname();
  const accountActive = isActive(accountMatches, pathname);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--ds-color-border-default)] bg-[var(--ds-color-background-canvas)]">
        <div className="mx-auto flex min-h-16 max-w-[var(--ds-layout-container-product)] items-center justify-between gap-3 px-4 md:px-10 xl:min-h-20 xl:gap-4">
          <BrandMark />
          <nav className="hidden min-w-0 items-center justify-center gap-1 xl:flex" aria-label="主导航">
            {navItems.map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} />
            ))}
          </nav>
          <div className="hidden shrink-0 items-center gap-3 lg:flex">
            <LanguagePill />
            <Link
              href="/account"
              aria-current={accountActive ? "page" : undefined}
              className={`inline-flex min-h-10 items-center gap-2 rounded-[var(--ds-radius-sm)] border px-3 py-2 text-sm font-bold transition ${
                accountActive
                  ? "border-[var(--ds-color-action-default)] bg-[var(--ds-color-action-subtle)] text-[var(--ds-color-action-default)]"
                  : "border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] text-[var(--ds-color-text-primary)] hover:bg-[var(--ds-color-action-subtle)]"
              }`}
            >
              <UserCircle aria-hidden="true" className="size-4 text-[var(--ds-color-action-default)]" />
              账号
            </Link>
          </div>
        </div>
      </header>
      <MobileBottomNav pathname={pathname} />
    </>
  );
}

function BrandMark() {
  return (
    <Link href="/" className="flex min-w-0 shrink-0 items-center gap-3" aria-label="FateZen AI 首页">
      <Image src={logo} alt="" width={44} height={44} className="size-10 shrink-0 object-contain" />
      <span className="min-w-0">
        <span className="block text-lg font-bold leading-none tracking-normal text-[var(--ds-color-text-primary)] md:text-xl">
          FateZen AI
        </span>
        <span className="mt-1 hidden text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--ds-color-text-muted)] sm:block">
          个性化行动时机助手
        </span>
      </span>
    </Link>
  );
}

function NavLink({
  item,
  pathname,
}: {
  item: (typeof navItems)[number];
  pathname: string;
}) {
  const active = isActive(item.match, pathname);

  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`relative inline-flex min-h-10 items-center justify-center border-b-2 px-4 py-2 text-sm font-semibold transition ${
        active
          ? "border-[var(--ds-color-brand-signal)] text-[var(--ds-color-text-primary)]"
          : "border-transparent text-[var(--ds-color-text-muted)] hover:border-[var(--ds-color-border-strong)] hover:text-[var(--ds-color-text-primary)]"
      }`}
    >
      {item.label}
    </Link>
  );
}

export function MobileBottomNav({ pathname }: { pathname: string }) {
  const accountActive = isActive(accountMatches, pathname);
  const bottomItems = [
    { href: "/", label: "首页", icon: Home, match: ["/"] },
    { href: "/daily", label: "Today", icon: CalendarDays, match: ["/daily"] },
    { href: "/chart", label: "命盘", icon: CircleDot, match: ["/chart"] },
    { href: "/account", label: "账户", icon: UserCircle, match: accountMatches },
  ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 grid gap-0 border-t border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-2 pb-2 pt-1.5 supports-[padding:max(0px)]:pb-[max(0.5rem,env(safe-area-inset-bottom))] xl:hidden"
      style={{ gridTemplateColumns: `repeat(${bottomItems.length}, minmax(0, 1fr))` }}
      aria-label="移动端底部导航"
    >
      {bottomItems.map((item) => {
        const Icon = item.icon;
        const active = item.href === "/account" ? accountActive : isActive(item.match, pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`grid min-h-[56px] place-items-center border-t-2 px-1 py-1.5 text-[11px] font-bold leading-none transition ${
              active
                ? "border-[var(--ds-color-brand-signal)] text-[var(--ds-color-text-primary)]"
                : "border-transparent text-[var(--ds-color-text-muted)] hover:bg-[var(--ds-color-action-subtle)] hover:text-[var(--ds-color-text-primary)]"
            }`}
          >
            <Icon aria-hidden="true" className="mb-1 size-4" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileNav({ open, pathname }: { open: boolean; pathname: string }) {
  if (!open) return null;
  const accountActive = isActive(accountMatches, pathname);

  return (
    <div id="mobile-navigation" className="border-t border-[var(--ds-color-border-default)] bg-[var(--ds-color-background-canvas)] px-5 pb-5 pt-3 xl:hidden">
      <nav className="mx-auto grid max-w-[var(--ds-layout-container-product)] gap-2" aria-label="移动端主导航">
        {navItems.map((item) => {
          const active = isActive(item.match, pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-12 items-center justify-between rounded-[var(--ds-radius-lg)] border px-4 py-3 text-sm font-bold transition ${
                active
                  ? "border-[var(--ds-color-action-default)] bg-[var(--ds-color-action-subtle)] text-[var(--ds-color-action-default)]"
                  : "border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] text-[var(--ds-color-text-primary)] hover:bg-[var(--ds-color-action-subtle)]"
              }`}
            >
              <span>{item.label}</span>
              <span className="text-xs font-semibold text-[var(--ds-color-text-muted)]">{item.description}</span>
            </Link>
          );
        })}
        <div className="mt-2 grid gap-2 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-3">
          <LanguagePill />
          <Link
            href="/account"
            aria-current={accountActive ? "page" : undefined}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-bold transition ${
              accountActive
                ? "bg-[var(--ds-color-action-subtle)] text-[var(--ds-color-action-default)]"
                : "bg-[var(--ds-color-action-default)] text-[var(--ds-color-action-on-action)] hover:bg-[var(--ds-color-action-hover)]"
            }`}
          >
            <UserCircle aria-hidden="true" className="size-4" />
            进入账号
          </Link>
        </div>
      </nav>
    </div>
  );
}

function LanguagePill() {
  return (
    <div className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-3 py-2 text-xs font-bold text-[var(--ds-color-text-muted)]">
      <Globe2 aria-hidden="true" className="size-4 text-[var(--ds-color-action-default)]" />
      简体中文
      <ChevronDown aria-hidden="true" className="size-3" />
    </div>
  );
}

function isActive(matches: string[], pathname: string) {
  return matches.some((match) => {
    if (match === "/") return pathname === "/";
    return pathname === match || pathname.startsWith(`${match}/`);
  });
}
