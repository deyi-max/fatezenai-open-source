import { InlineAlert } from "@/components/ui/inline-alert";

export function ChartLoading({ message }: { message: string }) {
  return (
    <InlineAlert
      tone="information"
      title="正在建立你的基础命盘"
      message={
        <div className="grid gap-3">
          <p>{message}</p>
          <div className="h-2 overflow-hidden rounded-full bg-[var(--ds-color-action-subtle)]">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-[var(--ds-color-action-default)]" />
          </div>
        </div>
      }
      size="sm"
    />
  );
}
