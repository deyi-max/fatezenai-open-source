import { Surface } from "@/components/ui/surface";
import type { NatalChart } from "@/lib/fortune/types";

type ReportSection = {
  title: string;
  content: string;
  listTitle?: string;
  list?: string[];
  riskTitle?: string;
  risks?: string[];
};

export function NatalReportSections({ chart }: { chart: NatalChart }) {
  const report = chart.userFacingZh;
  const sections: ReportSection[] = [
    { title: "性格画像", content: report.personality },
    {
      title: "事业方向",
      content: report.career.direction,
      listTitle: "适合方式",
      list: report.career.suitableModes,
      riskTitle: "事业提醒",
      risks: report.career.warnings,
    },
    {
      title: "财务与资源模式",
      content: report.wealth.pattern,
      listTitle: "资源优势",
      list: report.wealth.strengths,
      riskTitle: "财务风险",
      risks: report.wealth.risks,
    },
    {
      title: "感情模式",
      content: report.love.pattern,
      listTitle: "关系需求",
      list: report.love.needs,
      riskTitle: "感情风险",
      risks: report.love.risks,
    },
    {
      title: "人际关系",
      content: report.relationships.socialStyle,
      listTitle: "合作方式",
      list: [report.relationships.collaborationStyle],
      riskTitle: "人际提醒",
      risks: report.relationships.warnings,
    },
    {
      title: "自我状态",
      content: report.self.innerDrive,
      listTitle: "压力与恢复",
      list: [report.self.stressPattern, report.self.recoveryAdvice],
    },
  ];

  return (
    <section className="grid gap-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <ListPanel title="天生优势" items={report.strengths} />
        <ListPanel title="容易踩的坑" items={report.pitfalls} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        {sections.map((section) => (
          <ReportPanel
            key={section.title}
            title={section.title}
            content={section.content}
            listTitle={section.listTitle}
            items={section.list}
            riskTitle={section.riskTitle}
            risks={section.risks}
          />
        ))}
      </div>
      <Surface className="grid gap-3" elevation="overlay" tone="base">
        <h2 className="text-xl font-bold">今年主题</h2>
        <p className="text-sm leading-7 text-[var(--ds-color-text-muted)]">{report.currentYearBrief.theme}</p>
        <div className="grid gap-4 md:grid-cols-2">
          <ListBlock title="机会" items={report.currentYearBrief.opportunities} />
          <ListBlock title="提醒" items={report.currentYearBrief.cautions} />
        </div>
      </Surface>
    </section>
  );
}

function ReportPanel({
  title,
  content,
  listTitle,
  items,
  riskTitle,
  risks,
}: {
  title: string;
  content: string;
  listTitle?: string;
  items?: string[];
  riskTitle?: string;
  risks?: string[];
}) {
  return (
    <Surface className="grid gap-3" elevation="overlay" tone="base">
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="text-sm leading-7 text-[var(--ds-color-text-muted)]">{content}</p>
      {items && items.length > 0 ? (
        <ListBlock title={listTitle ?? "结构说明"} items={items} />
      ) : null}
      {risks && risks.length > 0 ? (
        <ListBlock title={riskTitle ?? "风险提醒"} items={risks} tone="risk" />
      ) : null}
    </Surface>
  );
}

function ListPanel({ title, items }: { title: string; items: string[] }) {
  return (
    <Surface className="grid gap-3" elevation="overlay" tone="base">
      <h2 className="text-xl font-bold">{title}</h2>
      <ul className="grid gap-2 text-sm leading-7 text-[var(--ds-color-text-muted)]">
        {items.map((item) => (
          <li key={item}>• {item}</li>
        ))}
      </ul>
    </Surface>
  );
}

function ListBlock({ title, items, tone = "normal" }: { title: string; items: string[]; tone?: "normal" | "risk" }) {
  return (
    <div>
      <p className={`font-semibold ${tone === "risk" ? "text-[var(--ds-color-status-destructive)]" : ""}`}>{title}</p>
      <ul className="mt-2 grid gap-2 text-sm leading-7 text-[var(--ds-color-text-muted)]">
        {items.map((item) => (
          <li key={item} className={tone === "risk" ? "text-[var(--ds-color-status-destructive)]" : undefined}>
            • {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
