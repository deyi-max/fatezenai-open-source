type SolarTimeCorrectionProps = {
  birthPlace: string;
  timezone: string;
  originalBirthTime: string | null;
  trueSolarTime: string | null;
  offsetMinutes: number | null;
  method: string;
};

export function SolarTimeCorrection({
  birthPlace,
  timezone,
  originalBirthTime,
  trueSolarTime,
  offsetMinutes,
  method,
}: SolarTimeCorrectionProps) {
  return (
    <div className="grid gap-3 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4 md:grid-cols-2 xl:grid-cols-3">
      <Metric label="出生地" value={birthPlace} />
      <Metric label="出生地时区" value={timezone} />
      <Metric label="原始出生时间" value={originalBirthTime ?? "不确定"} />
      <Metric label="真太阳时" value={trueSolarTime ?? "未校正"} />
      <Metric label="校正分钟数" value={offsetMinutes !== null ? `${offsetMinutes} 分钟` : "未校正"} />
      <Metric
        label="校正方法"
        value={
          method === "apparent_solar_time_v3"
            ? "视太阳时校正 v3"
            : method === "longitude_offset_v2"
              ? "经度校正 v2（历史）"
              : method === "longitude_offset_v1"
                ? "经度校正 v1（历史）"
                : "未使用时间校正"
        }
      />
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
