import { expect, test } from "@playwright/test";

test("首页解释 V1 价值并引导注册", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1, name: /在对的时间，\s*做对的下一步。/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /创建个人档案/ })).toHaveCount(2);
  await expect(page.getByRole("link", { name: /创建个人档案/ }).first()).toHaveAttribute("href", "/register");
  await expect(page.getByText("计算与结构")).toBeVisible();
  await expect(page.getByText("解释，不改写结论")).toBeVisible();

  const moduleIds = await page.locator("#navigation, #hero, #benefits, #use-cases, #features, #how-it-works, #faq, #final-cta, #footer").evaluateAll(
    (elements) => elements.map((element) => element.id),
  );
  expect(moduleIds).toEqual([
    "navigation",
    "hero",
    "benefits",
    "use-cases",
    "features",
    "how-it-works",
    "faq",
    "final-cta",
    "footer",
  ]);

  await expect(page.getByText(/FateZen Plus|Ask Oracle|Pricing|Premium|Subscription|Billing|Checkout|Paywall/)).toHaveCount(0);
});

test("首页不伪造用户评价或成功数字，并在桌面与移动端保持三色视觉", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator('[data-testid="testimonial-card"], [data-testid="testimonials-track"]')).toHaveCount(0);
  await expect(page.getByText(/Amazing|Life Changing|100% Accurate|Best AI|100万\+|98\.5%/i)).toHaveCount(0);
  const signalBackground = await page.getByText("Window", { exact: true }).evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  );
  expect(signalBackground).toBe("rgb(183, 245, 0)");
  const desktopOverflow = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(desktopOverflow.scrollWidth).toBeLessThanOrEqual(desktopOverflow.clientWidth + 1);

  await page.setViewportSize({ width: 375, height: 812 });
  await page.reload();

  const mobileOverflow = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(mobileOverflow.scrollWidth).toBeLessThanOrEqual(mobileOverflow.clientWidth + 1);
});

test("首页 FAQ 提供六个核心边界说明", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: /清楚说明，\s*不制造确定性。/ })).toBeVisible();
  await expect(page.locator('[data-testid="faq-item"]')).toHaveCount(6);

  await page.getByText("建议一定准确吗？").click();
  await expect(page.getByText(/没有任何工具能保证现实结果/)).toBeVisible();
  await expect(page.getByText(/必要的专业意见/)).toBeVisible();

  await page.getByText("为什么需要出生信息？").click();
  await expect(page.getByText(/用于建立个人结构/)).toBeVisible();
  await expect(page.getByText(/100% 准确|绝对安全|替你承担决定/)).toHaveCount(0);
});

test("首页情境示例可以筛选但不会伪装成查询入口", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "财务与消费" }).click();
  await expect(page.getByRole("heading", { name: "财务与消费" })).toBeVisible();
  await expect(page.getByText("安排大额消费")).toBeVisible();
  await expect(page.getByText("准备一次重要汇报")).toHaveCount(0);
  await expect(page.getByText(/以下只说明适用情境，不代表当前已开放独立场景计算/)).toBeVisible();
  await expect(page.getByRole("button", { name: /查询|计算|提交场景/ })).toHaveCount(0);
});

test("首页公开入口没有死链", async ({ page, request }) => {
  await page.goto("/");

  const hrefs = await page.locator("a[href]").evaluateAll((links) =>
    [...new Set(links.map((link) => link.getAttribute("href")).filter((href): href is string => Boolean(href)))],
  );

  for (const href of hrefs) {
    expect(href, "首页不应出现脚本链接").not.toMatch(/^javascript:/);
    if (href.startsWith("#")) {
      await expect(page.locator(href), `${href} 应指向当前页面中的有效区块`).toHaveCount(1);
      continue;
    }
    if (!href.startsWith("/")) continue;
    const [path = "/", hash] = href.split("#");
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), `${href} 不应返回 404`).not.toBe(404);
    if (hash && path === "/") {
      await expect(page.locator(`#${hash}`), `${href} 应指向当前页面中的有效区块`).toHaveCount(1);
    }
  }
});

test("Today 在未选择场景时显示正式行动姿态但不虚构精确窗口", async ({ page }) => {
  await page.goto("/daily?demo=1");

  await expect(page.getByText("今日行动姿态")).toBeVisible();
  await expect(page.getByRole("heading", { name: "推进" })).toBeVisible();
  await expect(page.getByText("精确时机窗口", { exact: true })).toBeVisible();
  await expect(page.getByText("暂不输出")).toBeVisible();
  await expect(page.getByRole("heading", { name: /不同领域，\s*不同节奏。/ })).toBeVisible();
  await expect(page.getByText(/今日总信号|今日顺势窗口|最佳行动窗口/)).toHaveCount(0);
});

test("旧产品入口已移除", async ({ page }) => {
  for (const path of ["/ask", "/subscribe", "/reflection", "/reading"]) {
    const response = await page.goto(path);
    expect(response?.status(), `${path} 应返回 404`).toBe(404);
    await expect(page.getByRole("heading", { name: "这个页面不存在" })).toBeVisible();
  }
});

test("注册页只说明当前免费产品数据", async ({ page }) => {
  await page.goto("/register");

  await expect(page.getByRole("heading", { name: "先创建账号，再建立你的命理档案" })).toBeVisible();
  await expect(
    page.locator("p:visible").filter({ hasText: "出生档案、基础命盘、Today 判断和历史记录都会归属到当前账号。" }),
  ).toBeVisible();
  await expect(page.getByText(/订阅权益|支付方式|Ask 次数/)).toHaveCount(0);
});
