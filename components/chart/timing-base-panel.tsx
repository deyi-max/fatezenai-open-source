import { Surface } from "@/components/ui/surface";
import type { NatalChart } from "@/lib/fortune/types";

export function TimingBasePanel({ chart }: { chart: NatalChart }) {
  return (
    <Surface className="grid gap-4" elevation="overlay" tone="base">
      <div>
        <p className="text-sm font-semibold text-[var(--ds-color-action-default)]">大运与流年基础</p>
        <h2 className="mt-2 text-2xl font-bold">后续每日判断的时间底盘</h2>
      </div>

      <div className="grid gap-3 text-sm leading-7 text-[var(--ds-color-text-muted)]">
        <p>
          当前流年：{chart.timingBase.currentYear.year} 年 {chart.timingBase.currentYear.pillar}，
          与日主关系为{chart.timingBase.currentYear.relationToDayMaster}。
        </p>
        {chart.timingBase.currentLuckCycle ? (
          <p>
            当前大运：{chart.timingBase.currentLuckCycle.pillar}，
            {chart.timingBase.currentLuckCycle.startAge}-{chart.timingBase.currentLuckCycle.endAge}岁，
            十神为{chart.timingBase.currentLuckCycle.tenGod}。
          </p>
        ) : (
          <p>当前大运需结合实际起运年龄继续校准。</p>
        )}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-3">
          <p className="text-sm font-semibold text-[var(--ds-color-text-primary)]">大运列表</p>
          <div className="mt-3 grid gap-2 text-xs leading-5 text-[var(--ds-color-text-muted)]">
            {chart.timingBase.luckCycles.length > 0 ? (
              chart.timingBase.luckCycles.map((cycle) => (
                <p key={`${cycle.startAge}-${cycle.endAge}-${cycle.stem}${cycle.branch}`}>
                  <span className="font-semibold text-[var(--ds-color-text-primary)]">
                    {cycle.startAge}-{cycle.endAge}岁 · {cycle.stem}
                    {cycle.branch}
                  </span>
                  {cycle.startYear && cycle.endYear ? `（${cycle.startYear}-${cycle.endYear}）` : ""}
                  ：{cycle.tenGod} / {cycle.elementRelation}
                </p>
              ))
            ) : (
              <p>大运需要结合出生时间继续校准。</p>
            )}
          </div>
        </div>
        <div className="rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-3">
          <p className="text-sm font-semibold text-[var(--ds-color-text-primary)]">流年使用方式</p>
          <div className="mt-3 grid gap-2 text-xs leading-5 text-[var(--ds-color-text-muted)]">
            <p>流年用于判断年度主轴，不单独决定事件结果。</p>
            <p>Today 会继续叠加流月、流日与本命结构，避免只按单一因素下绝对结论。</p>
            <p>遇到重大选择时，应同时核对现实信息，并在需要时寻求专业意见。</p>
          </div>
        </div>
      </div>

      <div className="grid gap-2">
        {chart.timingBase.annualFlows.map((flow) => (
          <div key={flow.year} className="rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-3">
            <div className="flex items-center justify-between gap-3 text-sm">
              <p className="font-semibold">
                {flow.year} · {flow.pillar}
              </p>
              <p className="text-[var(--ds-color-action-default)]">{flow.tenGod}</p>
            </div>
            <p className="mt-2 text-xs leading-5 text-[var(--ds-color-text-muted)]">
              {flow.elementRelation}：{flow.theme}
            </p>
          </div>
        ))}
      </div>
    </Surface>
  );
}
