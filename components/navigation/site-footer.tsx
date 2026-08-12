import Image from "next/image";
import Link from "next/link";
import logo from "@/brand/assets/logo/v1.2-r1/logo-symbol-256-v1.2-r1.png";

type SiteFooterProps = {
  className?: string;
};

const columns = [
  {
    title: "产品",
    items: [
      { label: "Today", href: "/daily" },
      { label: "命盘", href: "/chart" },
    ],
  },
  {
    title: "账户",
    items: [
      { label: "登录", href: "/login" },
      { label: "注册", href: "/register" },
    ],
  },
  {
    title: "了解",
    items: [
      { label: "常见问题", href: "/#faq" },
      { label: "首页", href: "/" },
    ],
  },
] as const;

export function SiteFooter({ className = "" }: SiteFooterProps) {
  return (
    <footer
      id="footer"
      className={`border-t border-[var(--ds-color-border-strong)] bg-[var(--ds-color-surface-default)] ${className}`}
    >
      <div className="mx-auto grid max-w-[var(--ds-layout-container-product)] gap-10 px-5 py-10 md:grid-cols-[1.4fr_0.6fr_0.6fr_0.6fr] md:px-10 md:py-14">
        <div>
          <div className="flex items-center gap-3">
            <Image src={logo} alt="" width={48} height={48} className="size-12 object-contain" />
            <div>
              <p className="text-lg font-black text-[var(--ds-color-text-primary)]">FateZen AI</p>
              <p className="mt-1 text-xs font-bold text-[var(--ds-color-text-muted)]">Know When to Move.</p>
            </div>
          </div>
          <p className="mt-5 max-w-sm text-sm leading-7 text-[var(--ds-color-text-muted)]">
            基于东方时序智慧的个性化行动时机助手。清楚理解今天的节奏，决定仍由你做。
          </p>
        </div>
        {columns.map((column) => <SiteFooterColumn key={column.title} title={column.title} items={column.items} />)}
      </div>
      <div className="border-t border-[var(--ds-color-border-default)]">
        <div className="mx-auto flex max-w-[var(--ds-layout-container-product)] flex-col gap-2 px-5 py-5 text-xs text-[var(--ds-color-text-muted)] sm:flex-row sm:items-center sm:justify-between md:px-10">
          <span>© 2026 FateZen AI. All rights reserved.</span>
          <span>简体中文</span>
        </div>
      </div>
    </footer>
  );
}

function SiteFooterColumn({
  title,
  items,
}: {
  title: string;
  items: ReadonlyArray<{ label: string; href: string }>;
}) {
  return (
    <div>
      <p className="text-sm font-black text-[var(--ds-color-text-primary)]">{title}</p>
      <ul className="mt-3 grid gap-2 text-xs leading-6 text-[var(--ds-color-text-muted)]">
        {items.map((item) => (
          <li key={item.href}>
            <Link className="inline-flex min-h-11 items-center hover:text-[var(--ds-color-action-default)]" href={item.href}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
