import { defineConfig, devices } from "@playwright/test";

const chromiumExecutablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
const chromiumLaunchOptions = chromiumExecutablePath ? { executablePath: chromiumExecutablePath } : undefined;

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60000,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : 2,
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  use: {
    baseURL: "http://127.0.0.1:3100",
    locale: "zh-CN",
    timezoneId: "Asia/Shanghai",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: process.env.PLAYWRIGHT_DISABLE_VIDEO ? "off" : "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1024, height: 900 }, launchOptions: chromiumLaunchOptions },
    },
    {
      name: "mobile-chrome",
      use: { ...devices["Pixel 5"], viewport: { width: 375, height: 812 }, launchOptions: chromiumLaunchOptions },
    },
    { name: "chromium-600", use: { ...devices["Desktop Chrome"], viewport: { width: 600, height: 900 } } },
    { name: "chromium-768", use: { ...devices["Desktop Chrome"], viewport: { width: 768, height: 1024 } } },
    { name: "chromium-1440", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 1000 } } },
    { name: "chromium-1920", use: { ...devices["Desktop Chrome"], viewport: { width: 1920, height: 1080 } } },
    { name: "firefox-1024", use: { ...devices["Desktop Firefox"], viewport: { width: 1024, height: 900 } } },
    { name: "webkit-1024", use: { ...devices["Desktop Safari"], viewport: { width: 1024, height: 900 } } },
  ],
  webServer: {
    command: "E2E_AUTH_BYPASS=1 NEXT_PUBLIC_SITE_URL=https://fatezenai.com NEXT_PUBLIC_GOOGLE_CLIENT_ID=e2e-google-client-id ./node_modules/.bin/next dev --webpack --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: false,
    timeout: 120000,
  },
});
