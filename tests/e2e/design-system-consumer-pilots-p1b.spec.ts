import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

const detailedProjects = new Set(["chromium", "mobile-chrome"]);
const coreBrowserProjects = new Set(["chromium", "firefox-1024", "webkit-1024"]);
const chromiumWidthProjects = new Set([
  "chromium",
  "mobile-chrome",
  "chromium-600",
  "chromium-768",
  "chromium-1440",
  "chromium-1920",
]);

test.beforeEach(async ({ page }) => {
  await page.route("**/api/account/me", async (route) => {
    await route.fulfill({ status: 401, json: { ok: false, error: { code: "UNAUTHORIZED" } } });
  });
});

function onlyDetailedProject(testInfo: TestInfo) {
  test.skip(!detailedProjects.has(testInfo.project.name), "详细业务分支只在桌面与移动 Chromium 执行");
}

function onlyCoreBrowser(testInfo: TestInfo) {
  test.skip(!coreBrowserProjects.has(testInfo.project.name), "跨浏览器核心用例只在 Chromium、Firefox 与 WebKit 执行");
}

async function expectNoHorizontalOverflow(page: Page) {
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
  }));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.viewport + 1);
}

async function expectNoAxeViolations(page: Page) {
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  const results = await new AxeBuilder({ page }).include("main").analyze();
  expect(results.violations).toEqual([]);
}

async function expectProductContainer(page: Page) {
  const maxWidth = await page.locator("main").evaluate((element) => getComputedStyle(element).maxWidth);
  expect(maxWidth).toBe("1200px");
}

async function expectVisibleButtonsAreTouchSafe(page: Page) {
  const buttons = page.locator("main button:visible");
  for (let index = 0; index < await buttons.count(); index += 1) {
    const size = await buttons.nth(index).evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    });
    expect(size.width, `按钮 ${index} 宽度不足`).toBeGreaterThanOrEqual(44);
    expect(size.height, `按钮 ${index} 高度不足`).toBeGreaterThanOrEqual(44);
  }
}

test("P1B 跨浏览器：Today 加载与未登录预览保持语义和恢复路径", async ({ page }, testInfo) => {
  onlyCoreBrowser(testInfo);

  let releaseRequest: (() => void) | undefined;
  const requestGate = new Promise<void>((resolve) => { releaseRequest = resolve; });
  await page.route("**/api/readings/daily", async (route) => {
    await requestGate;
    await route.fulfill({
      status: 401,
      json: { ok: false, error: { code: "UNAUTHORIZED", message: "需要登录" } },
    });
  });

  await page.goto("/daily");
  await expect(page.getByRole("heading", { name: "正在生成 Today 判断" })).toBeVisible();
  releaseRequest?.();
  await expect(page.getByRole("heading", { name: "今日预览", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "注册并建立命理档案" })).toBeVisible();
  await expect(page.getByRole("link", { name: "已有账号登录" })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await expectNoAxeViolations(page);
});

test("P1B Today：出生档案、命盘与通用错误指向正确恢复操作", async ({ page }, testInfo) => {
  onlyDetailedProject(testInfo);

  const failures = [
    { code: "BIRTH_PROFILE_REQUIRED", action: "填写出生信息" },
    { code: "NATAL_CHART_REQUIRED", action: "生成基础命盘" },
    { code: "CLIENT_ERROR", action: "返回账号中心" },
  ];

  for (const failure of failures) {
    await page.route("**/api/readings/daily", async (route) => {
      await route.fulfill({
        status: 400,
        json: { ok: false, error: { code: failure.code, message: `模拟 ${failure.code}` } },
      });
    });
    await page.goto("/daily");
    await expect(page.getByRole("heading", { name: "暂时无法生成 Today 判断" })).toBeVisible();
    await expect(page.getByRole("link", { name: failure.action })).toBeVisible();
    await page.unroute("**/api/readings/daily");
  }
});

test("P1B 六档宽度：Today 结果使用产品容器且不横向溢出", async ({ page }, testInfo) => {
  test.skip(!chromiumWidthProjects.has(testInfo.project.name), "六档宽度只在 Chromium 项目执行");
  await page.goto("/daily?demo=1");
  await expect(page.getByText("今日行动姿态")).toBeVisible();
  await expect(page.getByText("精确时机窗口", { exact: true })).toBeVisible();
  await expectProductContainer(page);
  await expectNoHorizontalOverflow(page);
});

test("P1B Chart：加载、Reduced Motion、未登录和生成失败均有明确反馈", async ({ page }, testInfo) => {
  onlyDetailedProject(testInfo);
  await page.emulateMedia({ reducedMotion: "reduce" });

  let releaseRequest: (() => void) | undefined;
  const requestGate = new Promise<void>((resolve) => { releaseRequest = resolve; });
  await page.route("**/api/charts/me", async (route) => {
    await requestGate;
    await route.fulfill({
      status: 401,
      json: { ok: false, error: { code: "UNAUTHORIZED", message: "请先登录" } },
    });
  });

  await page.goto("/chart");
  await expect(page.getByRole("heading", { name: "正在读取基础命盘..." })).toBeVisible();
  const progress = page.locator(".animate-pulse").first();
  const motion = await progress.evaluate((element) => {
    const style = getComputedStyle(element);
    return { duration: style.animationDuration, iterations: style.animationIterationCount };
  });
  const durationInSeconds = motion.duration.endsWith("ms")
    ? Number.parseFloat(motion.duration) / 1000
    : Number.parseFloat(motion.duration);
  expect(durationInSeconds).toBeLessThanOrEqual(0.00001);
  expect(motion.iterations).toBe("1");

  releaseRequest?.();
  await expect(page.getByRole("heading", { name: "暂时无法生成命盘" })).toBeVisible();
  await expect(page.getByText("需要先登录账号")).toBeVisible();
  await expect(page.getByRole("link", { name: "去登录" })).toBeVisible();

  await page.unroute("**/api/charts/me");
  await page.route("**/api/charts/me", async (route) => {
    await route.fulfill({
      status: 404,
      json: { ok: false, error: { code: "CHART_NOT_FOUND", message: "命盘不存在" } },
    });
  });
  await page.route("**/api/charts/generate", async (route) => {
    await route.fulfill({
      status: 422,
      json: { ok: false, error: { code: "BIRTH_PROFILE_REQUIRED", message: "需要出生信息" } },
    });
  });
  await page.goto("/chart");
  await expect(page.getByText("命盘暂时无法生成")).toBeVisible();
  await expect(page.getByRole("link", { name: "填写出生信息" })).toBeVisible();
  await expect(page.getByRole("link", { name: "返回账号中心" })).toBeVisible();
});

test("P1B 跨浏览器：命盘主视图、键盘 Tab 模式和分享卡可访问", async ({ page }, testInfo) => {
  onlyCoreBrowser(testInfo);
  await page.goto("/chart/demo");

  await expect(page.getByRole("heading", { name: "你的东方命盘" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "你的命盘如何被推演出来" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "生成不含出生信息的分享卡" })).toBeVisible();

  const overview = page.getByRole("tab", { name: /总览/ });
  const bazi = page.getByRole("tab", { name: /八字/ });
  await overview.focus();
  await page.keyboard.press("ArrowRight");
  await expect(bazi).toBeFocused();
  await expect(bazi).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: /融合/ })).toBeFocused();
  await page.keyboard.press("Home");
  await expect(overview).toBeFocused();

  await expectVisibleButtonsAreTouchSafe(page);
  await expectNoHorizontalOverflow(page);
  await expectNoAxeViolations(page);
});

test("P1B 六档宽度：命盘长内容与 30% 中英文扩展保持重排", async ({ page }, testInfo) => {
  test.skip(!chromiumWidthProjects.has(testInfo.project.name), "六档宽度只在 Chromium 项目执行");
  await page.goto("/chart/demo");
  const bazi = page.getByRole("tab", { name: /八字/ });
  await bazi.click();
  await expect(bazi).toHaveAttribute("aria-selected", "true");
  await page.locator("main p").evaluateAll((paragraphs) => {
    for (const paragraph of paragraphs.slice(0, 18)) {
      const original = paragraph.textContent ?? "";
      paragraph.textContent = `${original} ${original.slice(0, Math.ceil(original.length * 0.3))} Extended context`;
    }
  });
  await expectProductContainer(page);
  await expectNoHorizontalOverflow(page);
});

test("P1B Chart 分享：复制内容脱敏，成功和失败都向辅助技术播报", async ({ page }, testInfo) => {
  onlyDetailedProject(testInfo);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (value: string) => sessionStorage.setItem("p1b-share-text", value),
      },
    });
  });
  await page.goto("/chart/demo");

  const copyButton = page.getByRole("button", { name: "复制文案" });
  await copyButton.click();
  await expect(page.getByRole("status")).toHaveText("分享文案已复制。");
  const sharedText = await page.evaluate(() => sessionStorage.getItem("p1b-share-text") ?? "");
  expect(sharedText).toContain("我的 FateZen AI 基础命盘");
  expect(sharedText).not.toContain("1990-06-15");
  expect(sharedText).not.toContain("10:30");
  expect(sharedText).not.toContain("哈尔滨");
  expect(sharedText).not.toContain("45.75");

  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async () => { throw new Error("clipboard unavailable"); } },
    });
  });
  await copyButton.click();
  await expect(page.getByRole("status")).toHaveText("复制失败，请稍后重试。");
});

test("P1B 跨浏览器：首页预览保持内容层级、移动重排和 V1 免费边界", async ({ page }, testInfo) => {
  onlyCoreBrowser(testInfo);
  await page.goto("/");
  const preview = page.getByLabel("时机窗口示意");
  await expect(preview).toBeVisible();
  await expect(preview.getByText("Timing Window", { exact: true })).toBeVisible();
  await expect(preview.getByText("个人结构", { exact: true })).toBeVisible();
  await expect(preview.getByText("当天节律", { exact: true })).toBeVisible();
  await expect(preview.getByText("行动姿态", { exact: true })).toBeVisible();
  await expect(page.locator("main").getByText(/Premium|Pricing|Subscription|Billing|Checkout|Paywall|Upgrade/)).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
  await expectNoAxeViolations(page);
});
