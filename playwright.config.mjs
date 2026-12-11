import { defineConfig } from "@playwright/test";

const port = Number(process.env.HYAKUMON_TEST_PORT);
if (!Number.isInteger(port) || port < 8475 || port > 8499) {
  throw new Error("Name an available port from 8475 to 8499 in HYAKUMON_TEST_PORT.");
}
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  timeout: 60_000,
  reporter: "list",
  updateSnapshots: "none",
  snapshotPathTemplate: "{testDir}/screenshots/{platform}/{testFileName}/{arg}{ext}",
  expect: {
    toHaveScreenshot: { animations: "disabled", caret: "hide", scale: "css" },
  },
  use: {
    browserName: "chromium",
    baseURL,
    viewport: { width: 1280, height: 800 },
    locale: "en-US",
    timezoneId: "Asia/Tokyo",
    reducedMotion: "reduce",
    launchOptions: { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
    trace: "retain-on-failure",
  },
  webServer: {
    command: `node concepts/2/scripts/serve.mjs ${port}`,
    url: baseURL,
    reuseExistingServer: false,
  },
});
