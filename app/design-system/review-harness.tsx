"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { InlineAlert } from "@/components/ui/inline-alert";
import { PageShell, type PageShellVariant } from "@/components/ui/page-shell";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Surface } from "@/components/ui/surface";
import styles from "./catalog.module.css";

const timingOptions = [
  { value: "advance", label: "推进" },
  { value: "observe", label: "观察" },
  { value: "adjust", label: "调整" },
  { value: "consolidate", label: "适度收敛" },
];

type FixtureProps = {
  component: string;
  fixtureId: string;
  state?: string;
  children: ReactNode;
};

function Fixture({ component, fixtureId, state = "default", children }: FixtureProps) {
  return (
    <article
      className={styles.harnessItem}
      data-component={component}
      data-fixture-id={fixtureId}
      data-preview-state={state}
    >
      <h3>{fixtureId}</h3>
      {children}
    </article>
  );
}

const pageShellFixtures: Array<{
  fixtureId: string;
  variant: PageShellVariant;
  title: string;
  description: string;
  primaryAction?: ReactNode;
  secondaryAction?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}> = [
  {
    fixtureId: "page-shell-actions-aside",
    variant: "standard",
    title: "包含操作区与辅助信息",
    description: "验证主操作、次操作和辅助区域的顺序与响应式布局。",
    primaryAction: <Button>确认行动</Button>,
    secondaryAction: <Button variant="secondary">查看依据</Button>,
    aside: <Surface tone="sunken">辅助判断信息</Surface>,
    children: <p>正文内容</p>,
  },
  {
    fixtureId: "page-shell-standard",
    variant: "standard",
    title: "标准产品页面",
    description: "普通产品页面默认使用产品容器宽度。",
    children: <p>标准内容</p>,
  },
  {
    fixtureId: "page-shell-reading",
    variant: "reading",
    title: "阅读页面",
    description: "长篇判断与依据使用阅读宽度。",
    children: <p>阅读内容</p>,
  },
  {
    fixtureId: "page-shell-wide",
    variant: "wide",
    title: "批准的宽屏页面",
    description: "仅用于明确批准的数据分析或内部工具。",
    children: <p>宽屏内容</p>,
  },
  {
    fixtureId: "page-shell-long-text",
    variant: "standard",
    title: "中英文扩展内容仍需保持清晰、完整并且可以继续操作",
    description: "Personal timing guidance must remain readable when English and Chinese copy expands by at least thirty percent，所有关键判断、依据、限制与下一步行动均不得被截断。",
    children: <Button variant="secondary">查看完整判断依据与下一步行动</Button>,
  },
  {
    fixtureId: "page-shell-empty-content",
    variant: "standard",
    title: "暂无页面内容",
    description: "",
    children: null,
  },
];

export function PageShellHarness() {
  const [activeFixture, setActiveFixture] = useState(pageShellFixtures[0].fixtureId);
  const fixture = pageShellFixtures.find((candidate) => candidate.fixtureId === activeFixture) ?? pageShellFixtures[0];

  return (
    <>
      <nav aria-label="PageShell fixtures" className={`${styles.fixtureRow} ${styles.pageShellControls}`} data-component-matrix="PageShell">
        {pageShellFixtures.map((candidate) => (
          <Button
            key={candidate.fixtureId}
            aria-pressed={candidate.fixtureId === fixture.fixtureId}
            data-fixture-selector={candidate.fixtureId}
            onPress={() => setActiveFixture(candidate.fixtureId)}
            size="sm"
            variant="tertiary"
          >
            {candidate.variant} · {candidate.fixtureId.replace("page-shell-", "")}
          </Button>
        ))}
      </nav>
      <div
        className={styles.pageShellMatrix}
        data-component="PageShell"
        data-fixture-id={fixture.fixtureId}
        data-preview-state="default"
      >
        <PageShell
          as="div"
          description={fixture.description}
          eyebrow="Product container"
          primaryAction={fixture.primaryAction}
          secondaryAction={fixture.secondaryAction}
          aside={fixture.aside}
          title={fixture.title}
          titleAs="h3"
          variant={fixture.variant}
        >
          {fixture.children}
        </PageShell>
      </div>
    </>
  );
}

export function ReviewHarness() {
  const [buttonActivationCount, setButtonActivationCount] = useState(0);
  const [statusSm, setStatusSm] = useState("advance");
  const [statusMd, setStatusMd] = useState("observe");
  const [statusLg, setStatusLg] = useState("adjust");

  return (
    <div className={styles.harnessMatrix}>
      <section aria-labelledby="button-fixtures" className={styles.fixtureGroup}>
        <h2 id="button-fixtures">Button</h2>
        <div className={styles.harnessGrid}>
          <Fixture component="Button" fixtureId="button-primary-sm">
            <Button onPress={() => setButtonActivationCount((count) => count + 1)} size="sm">推进</Button>
            <span data-testid="button-activation-count">{buttonActivationCount}</span>
          </Fixture>
          <Fixture component="Button" fixtureId="button-secondary-md"><Button variant="secondary">查看依据</Button></Fixture>
          <Fixture component="Button" fixtureId="button-tertiary-lg"><Button size="lg" variant="tertiary">暂后处理</Button></Fixture>
          <Fixture component="Button" fixtureId="button-destructive"><Button variant="destructive">删除记录</Button></Fixture>
          <Fixture component="Button" fixtureId="button-loading" state="loading"><Button loading>正在生成判断</Button></Fixture>
          <Fixture component="Button" fixtureId="button-disabled" state="disabled"><Button disabled>暂不可用</Button></Fixture>
        </div>
      </section>

      <section aria-labelledby="field-fixtures" className={styles.fixtureGroup}>
        <h2 id="field-fixtures">Field</h2>
        <div className={styles.harnessGrid}>
          <Fixture component="Field" fixtureId="field-default-sm"><Field announce={false} label="行动场景" name="field-default" size="sm" /></Fixture>
          <Fixture component="Field" fixtureId="field-readonly" state="readonly"><Field announce={false} label="出生时区" name="field-readonly" readonly value="Asia/Shanghai" /></Fixture>
          <Fixture component="Field" fixtureId="field-loading" state="loading"><Field announce={false} label="正在验证" loading name="field-loading" /></Fixture>
          <Fixture component="Field" fixtureId="field-invalid" state="invalid"><Field announce={false} description="请使用有效日期。" invalid label="目标日期" name="field-invalid" /></Fixture>
          <Fixture component="Field" fixtureId="field-success" state="success"><Field announce={false} defaultValue="上海" label="所在地" name="field-success" success /></Fixture>
          <Fixture component="Field" fixtureId="field-warning" state="warning"><Field announce={false} label="出生时间" name="field-warning" size="lg" warning /></Fixture>
          <Fixture component="Field" fixtureId="field-disabled" state="disabled"><Field announce={false} disabled label="不可编辑信息" name="field-disabled" /></Fixture>
        </div>
      </section>

      <section aria-labelledby="surface-fixtures" className={styles.fixtureGroup}>
        <h2 id="surface-fixtures">Surface</h2>
        <div className={styles.harnessGrid}>
          <Fixture component="Surface" fixtureId="surface-base"><Surface tone="base">基础表面</Surface></Fixture>
          <Fixture component="Surface" fixtureId="surface-raised"><Surface elevation="raised" tone="raised">抬升表面</Surface></Fixture>
          <Fixture component="Surface" fixtureId="surface-sunken"><Surface tone="sunken">下沉表面</Surface></Fixture>
          <Fixture component="Surface" fixtureId="surface-inverse"><Surface elevation="overlay" tone="inverse"><Button variant="secondary">深色表面焦点</Button></Surface></Fixture>
          <Fixture component="Surface" fixtureId="surface-modal"><Surface elevation="modal">模态层级表面</Surface></Fixture>
        </div>
      </section>

      <section aria-labelledby="segmented-fixtures" className={styles.fixtureGroup}>
        <h2 id="segmented-fixtures">SegmentedControl</h2>
        <div className={styles.harnessGrid}>
          <Fixture component="SegmentedControl" fixtureId="segmented-sm"><SegmentedControl items={timingOptions} label="小尺寸状态" onChange={setStatusSm} size="sm" value={statusSm} /></Fixture>
          <Fixture component="SegmentedControl" fixtureId="segmented-md"><SegmentedControl items={timingOptions} label="中尺寸状态" onChange={setStatusMd} size="md" value={statusMd} /></Fixture>
          <Fixture component="SegmentedControl" fixtureId="segmented-lg"><SegmentedControl items={timingOptions} label="大尺寸状态" onChange={setStatusLg} size="lg" value={statusLg} /></Fixture>
          <Fixture component="SegmentedControl" fixtureId="segmented-disabled" state="disabled"><SegmentedControl disabled items={timingOptions} label="禁用状态" onChange={() => {}} value="consolidate" /></Fixture>
          <Fixture component="SegmentedControl" fixtureId="segmented-item-disabled" state="item-disabled"><SegmentedControl items={timingOptions.map((item) => item.value === "adjust" ? { ...item, disabled: true } : item)} label="单项禁用" onChange={setStatusMd} value={statusMd} /></Fixture>
        </div>
      </section>

      <section aria-labelledby="alert-fixtures" className={styles.fixtureGroup}>
        <h2 id="alert-fixtures">InlineAlert</h2>
        <div className={styles.harnessGrid}>
          <Fixture component="InlineAlert" fixtureId="alert-information-sm"><InlineAlert announce={false} message="当前信息用于说明判断依据。" size="sm" title="信息" tone="information" /></Fixture>
          <Fixture component="InlineAlert" fixtureId="alert-success"><InlineAlert announce={false} message="资料已保存。" title="已完成" tone="success" /></Fixture>
          <Fixture component="InlineAlert" fixtureId="alert-warning"><InlineAlert announce={false} message="时区仍需确认。" title="需要确认" tone="warning" /></Fixture>
          <Fixture component="InlineAlert" fixtureId="alert-destructive"><InlineAlert action={<Button variant="destructive">确认删除</Button>} announce={false} message="此操作会删除记录。" title="高影响操作" tone="destructive" /></Fixture>
        </div>
      </section>

      <section aria-labelledby="empty-fixtures" className={styles.fixtureGroup}>
        <h2 id="empty-fixtures">EmptyState</h2>
        <div className={styles.harnessGrid}>
          <Fixture component="EmptyState" fixtureId="empty-first-use-sm"><EmptyState action={<Button>开始记录</Button>} description="创建第一条行动记录。" size="sm" title="开始使用" variant="firstUse" /></Fixture>
          <Fixture component="EmptyState" fixtureId="empty-no-result-md"><EmptyState description="调整筛选条件后重试。" size="md" title="暂无匹配结果" variant="noResult" /></Fixture>
          <Fixture component="EmptyState" fixtureId="empty-cleared-lg"><EmptyState description="当前没有待处理事项。" size="lg" title="记录已清空" variant="cleared" /></Fixture>
          <Fixture component="EmptyState" fixtureId="empty-long-text" state="long-text"><EmptyState description="Personal timing guidance remains readable when bilingual copy expands by at least thirty percent，同时保留判断依据、限制和下一步行动。" title="扩展文案不会遮挡关键信息或操作" variant="noResult" /></Fixture>
          <Fixture component="EmptyState" fixtureId="empty-content" state="empty-content"><EmptyState description="" title="暂无内容" variant="noResult" /></Fixture>
        </div>
      </section>
    </div>
  );
}
