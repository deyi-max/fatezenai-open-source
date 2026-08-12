import Image from "next/image";
import Link from "next/link";
import logo from "@/brand/assets/logo/v1.2-r1/logo-symbol-256-v1.2-r1.png";

const productLinks = [
  { href: "/daily", label: "今日" },
  { href: "/chart", label: "命盘" },
];

export function LandingNavigation() {
  return (
    <header id="navigation" className="sticky top-0 z-50 border-b border-[var(--ds-color-border-default)] bg-[var(--ds-color-background-canvas)]">
      <div className="mx-auto flex min-h-16 max-w-[var(--ds-layout-container-product)] items-center justify-between gap-4 px-5 md:min-h-20 md:px-10">
        <LogoLink />

        <nav className="hidden items-center gap-1 md:flex" aria-label="官网主导航">
          {productLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex min-h-11 items-center border-b-2 border-transparent px-4 text-sm font-bold text-[var(--ds-color-text-muted)] transition-colors hover:border-[var(--ds-color-brand-signal)] hover:text-[var(--ds-color-text-primary)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center justify-center px-4 text-sm font-bold text-[var(--ds-color-text-primary)] transition-colors hover:bg-[var(--ds-color-action-subtle)]"
          >
            登录
          </Link>
          <Link
            href="/register"
            className="inline-flex min-h-11 items-center justify-center rounded-[var(--ds-radius-sm)] bg-[var(--ds-color-action-default)] px-5 text-sm font-bold text-[var(--ds-color-action-on-action)] transition-colors hover:bg-[var(--ds-color-action-hover)]"
          >
            注册
          </Link>
        </div>

        <details className="relative md:hidden">
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center justify-center rounded-[var(--ds-radius-sm)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-4 text-sm font-bold text-[var(--ds-color-text-primary)]">
            菜单
          </summary>
          <nav
            className="absolute right-0 top-[calc(100%+0.75rem)] grid min-w-52 gap-1 border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-2"
            aria-label="移动端官网导航"
          >
            {[...productLinks, { href: "/login", label: "登录" }].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex min-h-11 items-center rounded-[var(--ds-radius-md)] px-4 text-sm font-bold text-[var(--ds-color-text-primary)] hover:bg-[var(--ds-color-action-subtle)]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/register"
              className="inline-flex min-h-11 items-center justify-center rounded-[var(--ds-radius-md)] bg-[var(--ds-color-action-default)] px-4 text-sm font-bold text-[var(--ds-color-action-on-action)]"
            >
              注册
            </Link>
          </nav>
        </details>
      </div>
    </header>
  );
}

export function LogoLink() {
  return (
    <Link href="/" className="flex min-w-0 items-center gap-3" aria-label="FateZen AI 首页">
      <Image
        src={logo}
        alt=""
        width={44}
        height={44}
        priority
        className="size-10 object-contain md:size-11"
      />
      <span className="min-w-0">
        <span className="block text-lg font-black leading-none text-[var(--ds-color-text-primary)] md:text-xl">
          FateZen AI
        </span>
        <span className="mt-1 hidden text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--ds-color-text-muted)] sm:block">
          Know When to Move.
        </span>
      </span>
    </Link>
  );
}
