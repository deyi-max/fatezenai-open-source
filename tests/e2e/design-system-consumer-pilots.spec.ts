import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";

const detailedProjects = new Set(["chromium", "mobile-chrome"]);
const chromiumWidthProjects = new Set([
  "chromium",
  "mobile-chrome",
  "chromium-600",
  "chromium-768",
  "chromium-1440",
  "chromium-1920",
]);

function onlyDetailedProject(testInfo: TestInfo) {
  test.skip(!detailedProjects.has(testInfo.project.name), "详细业务分支只在桌面与移动 Chromium 执行");
}

async function focusByKeyboard(page: Page, target: Locator) {
  const key = page.context().browser()?.browserType().name() === "webkit" ? "Alt+Tab" : "Tab";
  for (let index = 0; index < 80; index += 1) {
    await page.keyboard.press(key);
    if (await target.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error("键盘无法到达目标");
}

async function expectNoHorizontalOverflow(page: Page) {
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
  }));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.viewport + 1);
}

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).include("main").analyze();
  expect(results.violations).toEqual([]);
}

async function expectTouchTargets(page: Page) {
  const targets = page.locator("main button:visible, main input:visible, main select:visible, main a:visible");
  const count = await targets.count();
  for (let index = 0; index < count; index += 1) {
    const target = targets.nth(index);
    const box = await target.evaluate((element) => {
      const input = element instanceof HTMLInputElement ? element : null;
      const measured = input && ["checkbox", "radio"].includes(input.type)
        ? input.closest("label") ?? input
        : element;
      const rect = measured.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    });
    expect(box, `交互目标 ${index} 缺少布局框`).not.toBeNull();
    expect(box?.width ?? 0, `交互目标 ${index} 宽度不足`).toBeGreaterThanOrEqual(44);
    expect(box?.height ?? 0, `交互目标 ${index} 高度不足`).toBeGreaterThanOrEqual(44);
  }
}

async function expectConsumerPageQuality(page: Page) {
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await expectNoHorizontalOverflow(page);
  await expectNoAxeViolations(page);
  await expectTouchTargets(page);
  await expect(page.locator("main").getByText(/Premium|Pricing|Subscription|Billing|Checkout|Paywall|Upgrade/)).toHaveCount(0);
}

test("P1A 跨浏览器：404 Consumer 保持语义、双返回路径和触控安全", async ({ page }) => {
  const response = await page.goto("/design-system-consumer-not-found");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "这个页面不存在" })).toBeVisible();
  await expect(page.getByRole("link", { name: "回到账号" })).toBeVisible();
  await expect(page.getByRole("link", { name: "打开 Today" })).toBeVisible();
  await expectConsumerPageQuality(page);
});

test("P1A 跨浏览器：认证失败 Consumer 保持 Field、Button、Alert 和 Focus", async ({ page }) => {
  await page.goto("/auth/client-callback?auth_error=expired");
  await expect(page.getByRole("heading", { name: "邮箱确认没有完成" })).toBeVisible();
  await expect(page.getByText("确认链接已失效或已被使用，请重新发送确认邮件。")).toBeVisible();

  const email = page.getByRole("textbox", { name: "注册邮箱" });
  const resend = page.getByRole("button", { name: "重新发送确认邮件" });
  await focusByKeyboard(page, email);
  await expect(email).toBeFocused();
  await focusByKeyboard(page, resend);
  await expect(resend).toHaveCSS("outline-style", /solid|auto/);
  await page.keyboard.press("Enter");
  await expect(page.getByText("请输入邮箱地址。")).toBeVisible();
  await expectConsumerPageQuality(page);
});

test("P1A 六档宽度：普通产品页使用 1200px 产品容器且无横向溢出", async ({ page }, testInfo) => {
  test.skip(!chromiumWidthProjects.has(testInfo.project.name), "六档宽度只在 Chromium 项目执行");
  await page.goto("/login");
  const main = page.locator("main");
  await expect(main).toBeVisible();
  const maxWidth = await main.evaluate((element) => getComputedStyle(element).maxWidth);
  expect(maxWidth).toBe("1200px");
  await expectNoHorizontalOverflow(page);
});

test("P1A Account Continue：失败与未登录重定向都有明确结果", async ({ page }, testInfo) => {
  onlyDetailedProject(testInfo);

  await page.route("**/api/account/me", async (route) => {
    await route.fulfill({ status: 500, json: { ok: false, error: { message: "测试错误" } } });
  });
  await page.goto("/account/continue");
  await expect(page.getByRole("heading", { name: "正在进入你的账号" })).toBeVisible();
  await expect(page.getByText("账号资料读取失败，请稍后重试。")).toBeVisible();
  await expectConsumerPageQuality(page);

  await page.unroute("**/api/account/me");
  await page.route("**/api/account/me", async (route) => {
    await route.fulfill({ status: 401, json: { ok: false } });
  });
  await page.goto("/account/continue");
  await expect(page).toHaveURL(/\/login$/);
});

test("P1A Account Setup：checking、未登录、未验证与 ready 四状态可回归", async ({ page }, testInfo) => {
  onlyDetailedProject(testInfo);

  let state: "signed-out" | "unverified" | "ready" | "profile" = "signed-out";
  let releaseChecking: (() => void) | undefined;
  const checkingGate = new Promise<void>((resolve) => { releaseChecking = resolve; });
  let firstRequest = true;

  await page.route("**/api/account/me", async (route) => {
    if (firstRequest) {
      firstRequest = false;
      await checkingGate;
    }
    if (state === "signed-out") {
      await route.fulfill({ status: 401, json: { ok: false, error: { message: "没有检测到登录状态，请先注册或登录。" } } });
      return;
    }
    await route.fulfill({
      status: 200,
      json: {
        ok: true,
        data: {
          user: {
            email: "solo@example.com",
            emailConfirmedAt: state === "unverified" ? null : "2026-07-21T00:00:00.000Z",
          },
          hasBirthProfile: state === "ready",
          hasNatalChart: state === "ready",
        },
      },
    });
  });

  await page.goto("/account/setup");
  await expect(page.getByRole("heading", { name: "正在确认你的账号状态" })).toBeVisible();
  releaseChecking?.();
  await expect(page.getByRole("heading", { name: "先登录，再建立你的命理档案" })).toBeVisible();

  state = "unverified";
  await page.reload();
  await expect(page.getByRole("heading", { name: "邮箱尚未确认，暂不能建立命理档案" })).toBeVisible();
  await page.route("**/api/auth/resend-confirmation", async (route) => {
    await route.fulfill({ status: 200, json: { ok: true } });
  });
  await page.getByRole("button", { name: "重新发送确认邮件" }).click();
  await expect(page.getByText(/确认邮件已重新发送/)).toBeVisible();

  state = "ready";
  await page.reload();
  await expect(page.getByRole("heading", { name: "你的基础命盘已经建立", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "打开 Today" })).toBeVisible();

  state = "profile";
  await page.reload();
  await expect(page.getByRole("heading", { name: "先建立你的基础命理档案" })).toBeVisible();
  await page.getByRole("checkbox", { name: /我不确定出生时间/ }).check();
  await page.getByRole("button", { name: "生成基础命盘" }).click();
  await expect(page.getByLabel("出生日期")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("出生日期、时间和不确定状态")).toBeVisible();
});

test("P1A Account Dashboard：编辑、保存、退出和删除确认可回归", async ({ page }, testInfo) => {
  onlyDetailedProject(testInfo);

  await page.route("**/api/account/me", async (route) => {
    await route.fulfill({
      status: 200,
      json: {
        ok: true,
        data: {
          user: { email: "solo@example.com", emailConfirmedAt: "2026-07-21T00:00:00.000Z" },
          profile: { display_name: "Solo", timezone: "Asia/Shanghai", locale: "zh-CN", onboarding_status: "complete" },
          birthProfile: null,
          hasBirthProfile: false,
          hasNatalChart: false,
        },
      },
    });
  });
  await page.route("**/api/account/profile", async (route) => {
    await route.fulfill({ status: 200, json: { ok: true } });
  });
  await page.route("**/api/auth/sign-out", async (route) => {
    await route.fulfill({ status: 200, json: { ok: true } });
  });

  await page.goto("/account");
  await expect(page.getByRole("heading", { name: "管理你的 FateZen AI 账号" })).toBeVisible();
  await page.getByRole("textbox", { name: "昵称" }).fill("Solo Founder");
  await page.getByRole("button", { name: "保存账号资料" }).click();
  await expect(page.getByText("账号资料已保存。")).toBeVisible();

  await page.getByRole("button", { name: "删除账号和全部数据" }).click();
  await expect(page.getByRole("alertdialog", { name: "确认删除账号数据" })).toBeVisible();
  await page.getByRole("button", { name: "取消" }).click();
  await expect(page.getByRole("alertdialog", { name: "确认删除账号数据" })).toHaveCount(0);

  await page.getByRole("button", { name: "退出登录" }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test("P1A Password Auth：登录、注册、找回、重置与校验模式均可操作", async ({ page }, testInfo) => {
  onlyDetailedProject(testInfo);

  const cases = [
    { path: "/login", button: "登录", dialog: "登录信息不完整" },
    { path: "/register", button: "注册账号", dialog: "注册信息不完整" },
    { path: "/forgot-password", button: "发送重置邮件", dialog: "找回密码信息不完整" },
    { path: "/reset-password", button: "更新密码", dialog: "请填写新密码" },
  ];

  for (const item of cases) {
    await page.goto(item.path);
    const submitButton = page.getByRole("button", { name: item.button, exact: true });
    await expect(submitButton).toBeEnabled();
    await submitButton.click();
    await expect(page.getByRole("alertdialog", { name: item.dialog })).toBeVisible();
    await page.getByRole("button", { name: "我知道了" }).click();
  }
});

test("P1A Account Recovery：无效邮箱失败且有效邮箱只返回中性结果", async ({ page }, testInfo) => {
  onlyDetailedProject(testInfo);

  await page.route("**/api/auth/recover-account", async (route) => {
    const email = JSON.parse(route.request().postData() ?? "{}").email;
    if (email === "bad@example.com") {
      await route.fulfill({ status: 400, json: { ok: false, error: { message: "请输入有效邮箱地址" } } });
      return;
    }
    await route.fulfill({
      status: 200,
      json: { ok: true, data: { message: "如果该邮箱存在，我们会发送账号恢复邮件。" } },
    });
  });

  await page.goto("/recover-account");
  const email = page.getByRole("textbox", { name: "邮箱" });
  await email.fill("bad@example.com");
  await page.getByRole("button", { name: "发送账号恢复邮件" }).click();
  await expect(page.getByRole("alertdialog", { name: "账号恢复请求失败" })).toBeVisible();
  await page.getByRole("button", { name: "我知道了" }).click();

  await email.fill("someone@example.com");
  await page.getByRole("button", { name: "发送账号恢复邮件" }).click();
  await expect(page.getByRole("alertdialog", { name: "账号恢复邮件已处理" })).toContainText("如果该邮箱存在");
});

// 本套件是现有 P1 Consumer 的浏览器模拟验收，不声称执行了真实账号、真实邮件、生产数据、真机或原生屏幕阅读器测试。
