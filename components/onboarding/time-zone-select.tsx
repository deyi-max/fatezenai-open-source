"use client";

import { useMemo, useState } from "react";
import { timeZoneOptions } from "@/lib/geo/time-zones";

type TimeZoneSelectProps = {
  label: string;
  value: string;
  hint?: string;
  error?: string;
  onChange: (value: string) => void;
};

export function TimeZoneSelect({ label, value, hint, error, onChange }: TimeZoneSelectProps) {
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return timeZoneOptions.slice(0, 12);
    return timeZoneOptions
      .filter((item) => item.value.toLowerCase().includes(normalizedQuery) || item.searchText.includes(normalizedQuery))
      .slice(0, 12);
  }, [query]);

  function select(valueToSelect: string) {
    onChange(valueToSelect);
    setQuery(valueToSelect);
    setOpen(false);
  }

  return (
    <div className="relative grid gap-2 text-sm font-medium text-[var(--ds-color-text-primary)]">
      <label className="grid gap-2">
        <span>{label}</span>
        <input
          aria-label={label}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${label}-timezone-options`}
          value={open ? query : value}
          onFocus={() => {
            setQuery(value);
            setOpen(true);
          }}
          onChange={(event) => {
            const nextQuery = event.target.value;
            setQuery(nextQuery);
            setOpen(true);
            if (timeZoneOptions.some((item) => item.value === nextQuery)) onChange(nextQuery);
          }}
          className="min-h-12 rounded-[var(--ds-radius-md)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-4 py-2 text-base text-[var(--ds-color-text-primary)] outline-none transition placeholder:text-[var(--ds-color-text-muted)] focus-visible:border-[var(--ds-color-action-default)]"
          placeholder="搜索城市、国家或 IANA 时区"
        />
      </label>

      {hint ? <p className="text-xs leading-5 text-[var(--ds-color-text-muted)]">{hint}</p> : null}
      {error ? <p className="text-sm text-[var(--ds-color-status-destructive)]">{error}</p> : null}

      {open ? (
        <div
          id={`${label}-timezone-options`}
          role="listbox"
          className="absolute top-full z-30 mt-1 max-h-72 w-full overflow-auto rounded-md border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] shadow-xl"
        >
          {filtered.length > 0 ? (
            filtered.map((option) => (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={option.value === value}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => select(option.value)}
                className="grid w-full gap-1 border-b border-[var(--ds-color-border-default)]/70 px-3 py-2 text-left text-sm last:border-b-0 hover:bg-[var(--ds-color-action-subtle)]"
              >
                <span className="font-semibold">{option.value}</span>
                <span className="text-xs leading-5 text-[var(--ds-color-text-muted)]">{option.label}</span>
              </button>
            ))
          ) : (
            <p className="px-3 py-2 text-sm text-[var(--ds-color-text-muted)]">没有找到匹配时区。</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
