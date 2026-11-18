import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  outputDir: "../../work/test-results",
  timeout: 45000,
  expect: { timeout: 8000 },
  fullyParallel: true,
  workers: 3,
  reporter: "list",
  use: {
    baseURL: process.env.AFTERHOURS_TEST_URL ?? "http://127.0.0.1:5173",
    channel: process.env.CI ? undefined : "chrome",
    viewport: { width: 1440, height: 1000 },
    launchOptions: {
      args: [
        "--use-fake-ui-for-media-stream",
        "--use-fake-device-for-media-stream",
      ],
    },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: process.env.AFTERHOURS_TEST_URL
    ? undefined
    : {
        command: "npm run dev",
        url: "http://127.0.0.1:5173",
        reuseExistingServer: !process.env.CI,
        // A public placeholder enables the client in isolated auth UI tests. The
        // tests intercept auth requests; no server credential or bypass is added.
        env: {
          VITE_NEON_AUTH_URL:
            process.env.VITE_NEON_AUTH_URL ??
            "https://auth-ui-tests.example.invalid",
        },
      },
});
