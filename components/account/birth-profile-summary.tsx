type BirthProfileSummaryProps = {
  birthDate: string;
  birthTime: string | null;
  birthPlace: string;
  timezone: string;
  latitude?: number | null;
  longitude?: number | null;
};

export function BirthProfileSummary({
  birthDate,
  birthTime,
  birthPlace,
  timezone,
  latitude,
  longitude,
}: BirthProfileSummaryProps) {
  return (
    <div className="grid gap-3 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4 md:grid-cols-2">
      <Metric label="出生日期" value={birthDate} />
      <Metric label="出生时间" value={birthTime ?? "不确定"} />
      <Metric label="出生地" value={birthPlace} />
      <Metric label="出生地时区" value={timezone} />
      <Metric label="经纬度" value={latitude != null && longitude != null ? `${latitude}, ${longitude}` : "未记录"} />
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold text-[var(--ds-color-text-muted)]">{label}</p>
      <p className="mt-1 break-words text-sm font-bold text-[var(--ds-color-text-primary)]">{value}</p>
    </div>
  );
}
