"use client";

import { useMemo, useState } from "react";

const categories = [
  {
    id: "work",
    label: "工作与事业",
    items: ["准备一次重要汇报", "安排求职面试", "提出晋升沟通", "复核离职行动时机"],
  },
  {
    id: "business",
    label: "商务与合作",
    items: ["安排合作沟通", "准备签约流程", "跟进关键客户", "重新讨论报价"],
  },
  {
    id: "relationship",
    label: "关系与沟通",
    items: ["发起一次重要对话", "处理关系分歧", "表达真实需求", "修复一次误解"],
  },
  {
    id: "finance",
    label: "财务与消费",
    items: ["制定月度预算", "比较重要报价", "安排大额消费", "复核长期支出"],
  },
  {
    id: "growth",
    label: "个人成长",
    items: ["开始新的学习计划", "调整作息节奏", "复盘阶段目标", "重启搁置项目"],
  },
  {
    id: "daily",
    label: "重要日常行动",
    items: ["安排搬家事项", "预约重要会面", "提交关键材料", "处理长期待办"],
  },
] as const;

export function UseCases() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [query, setQuery] = useState("");

  const visibleGroups = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("zh-CN");
    return categories
      .filter((category) => activeCategory === "all" || category.id === activeCategory)
      .map((category) => ({
        ...category,
        items: category.items.filter((item) => item.toLocaleLowerCase("zh-CN").includes(normalizedQuery)),
      }))
      .filter((category) => category.items.length > 0);
  }, [activeCategory, query]);

  return (
    <section id="use-cases" aria-labelledby="use-cases-title" className="border-y border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] py-20 md:py-32">
      <div className="mx-auto max-w-[var(--ds-layout-container-product)] px-5 md:px-10">
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[var(--ds-color-text-muted)]">具体情境</p>
            <h2 id="use-cases-title" className="mt-5 text-4xl font-black leading-[1.02] tracking-[-0.04em] text-[var(--ds-color-text-primary)] md:text-6xl">
              时机不是抽象概念。
              <br />
              它发生在下一步之前。
            </h2>
          </div>
          <p className="max-w-2xl text-base leading-8 text-[var(--ds-color-text-muted)]">
            工作沟通、合作推进、个人安排或重要消费，都存在等待、准备、调整与行动的节奏。以下只说明适用情境，不代表当前已开放独立场景计算。
          </p>
        </div>

        <div className="mt-14 grid gap-8">
          <div className="grid gap-5 border-y border-[var(--ds-color-border-strong)] py-5 lg:grid-cols-[1fr_2fr] lg:items-end">
            <label className="grid gap-2 text-xs font-black uppercase tracking-[0.14em] text-[var(--ds-color-text-muted)]">
              查找情境示例
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="例如：汇报、预算、会面"
                className="min-h-12 border-0 border-b border-[var(--ds-color-border-strong)] bg-transparent px-0 text-base font-normal tracking-normal text-[var(--ds-color-text-primary)] placeholder:text-[var(--ds-color-text-muted)]"
              />
            </label>
            <div className="flex flex-wrap justify-start gap-2 lg:justify-end" aria-label="情境分类筛选">
              <FilterButton active={activeCategory === "all"} onClick={() => setActiveCategory("all")}>
                全部
              </FilterButton>
              {categories.map((category) => (
                <FilterButton
                  key={category.id}
                  active={activeCategory === category.id}
                  onClick={() => setActiveCategory(category.id)}
                >
                  {category.label}
                </FilterButton>
              ))}
            </div>
          </div>

          {visibleGroups.length ? (
            <div className="grid border-l border-t border-[var(--ds-color-border-default)] md:grid-cols-2 xl:grid-cols-3" aria-live="polite">
              {visibleGroups.map((category) => (
                <article
                  key={category.id}
                  className="min-h-64 border-b border-r border-[var(--ds-color-border-default)] p-6 md:p-8"
                >
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--ds-color-text-muted)]">
                    Timing context
                  </p>
                  <h3 className="mt-5 text-2xl font-black tracking-[-0.03em] text-[var(--ds-color-text-primary)]">{category.label}</h3>
                  <ul className="mt-8 grid gap-0 text-sm leading-7 text-[var(--ds-color-text-muted)]">
                    {category.items.map((item) => (
                      <li key={item} className="flex items-center gap-3 border-t border-[var(--ds-color-border-default)] py-3">
                        <span className="size-1.5 bg-[var(--ds-color-brand-signal)]" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          ) : (
            <p className="border border-[var(--ds-color-border-default)] p-6 text-sm text-[var(--ds-color-text-muted)]">
              暂未找到匹配的情境示例。你仍可以查看全部分类，当前版本不提供自由输入查询。
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function FilterButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-11 rounded-[var(--ds-radius-sm)] border px-4 text-sm font-bold transition-colors ${
        active
          ? "border-[var(--ds-color-action-default)] bg-[var(--ds-color-action-default)] text-[var(--ds-color-action-on-action)]"
          : "border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] text-[var(--ds-color-text-primary)] hover:bg-[var(--ds-color-action-subtle)]"
      }`}
    >
      {children}
    </button>
  );
}
