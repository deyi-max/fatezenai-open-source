import type { Metadata } from "next";
import catalog from "@/design-system/components/catalog.json";
import { Button } from "@/components/ui/button";
import styles from "./catalog.module.css";
import { PageShellHarness, ReviewHarness } from "./review-harness";

export const metadata: Metadata = {
  title: "FateZen Design System Catalog",
  description: "FateZen AI 内部组件目录与质量测试 Harness",
  robots: { index: false, follow: false },
};

const layerName: Record<string, string> = {
  primitive: "Primitives",
  interaction: "Interaction",
  feedback: "Feedback",
  navigation: "Navigation",
  fatezen: "FateZen Domain",
};

export default function DesignSystemCatalogPage() {
  const groups = Object.entries(
    Object.groupBy(catalog.components, (component) => component.layer),
  );

  return (
    <main className={styles.page} data-ds-theme="system">
      <header className={styles.hero}>
        <p className={styles.eyebrow}>Internal · No index</p>
        <h1>FateZen Design System Catalog</h1>
        <p>
          代码优先的规格登记、实现状态与质量证据统一入口。Draft 只表示已登记，不表示组件已经实现或通过验收。
        </p>
        <div className={styles.actions}>
          <Button>推进下一步</Button>
          <a href="#components">查看全部组件</a>
        </div>
      </header>

      <section aria-labelledby="harness-heading" className={styles.section}>
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>Component Test Harness</p>
            <h2 id="harness-heading">核心实现验证</h2>
          </div>
          <span className={styles.status}>Review</span>
        </div>
        <ReviewHarness />
      </section>

      <PageShellHarness />

      <section aria-labelledby="components-heading" className={styles.section} id="components">
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>Catalog {catalog.version}</p>
            <h2 id="components-heading">全部 {catalog.components.length} 个职责</h2>
          </div>
          <p>正式产品状态：{catalog.canonicalProductStatuses.join(" / ")}</p>
        </div>

        {groups.map(([layer, components]) => (
          <section aria-labelledby={`layer-${layer}`} className={styles.layer} key={layer}>
            <h3 id={`layer-${layer}`}>{layerName[layer] ?? layer}</h3>
            <div className={styles.catalogGrid}>
              {components?.map((component) => (
                <article className={styles.componentCard} key={component.name}>
                  <div className={styles.cardHeading}>
                    <div>
                      <h4>{component.name}</h4>
                      <p>{component.nameZh}</p>
                    </div>
                    <span data-status={component.status}>{component.status}</span>
                  </div>
                  <p>{component.purpose}</p>
                  <dl>
                    <div><dt>Version</dt><dd>{component.version}</dd></div>
                    <div><dt>Variants</dt><dd>{component.variants.join(" · ")}</dd></div>
                    <div><dt>States</dt><dd>{component.stateMatrix.join(" · ")}</dd></div>
                    <div><dt>Code</dt><dd>{component.codeLocation.status}</dd></div>
                    <div><dt>Evidence</dt><dd>{component.acceptanceEvidence.length > 0 ? "tracked" : "planned"}</dd></div>
                  </dl>
                </article>
              ))}
            </div>
          </section>
        ))}
      </section>
    </main>
  );
}
