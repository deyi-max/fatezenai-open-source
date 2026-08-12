import type { ReactNode } from "react";
import { TopNav } from "@/components/navigation/top-nav";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--ds-color-background-canvas)] pb-24 text-[var(--ds-color-text-primary)] xl:pb-0">
      <TopNav />
      {children}
    </div>
  );
}
