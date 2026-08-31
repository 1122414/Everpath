import { defineConfig, devices } from "@playwright/test";

const browserChannel = process.env.PLAYWRIGHT_CHANNEL === "chrome" ? "chrome" : undefined;
const testPort = process.env.PLAYWRIGHT_PORT ?? "3000";
const baseURL = `http://localhost:${testPort}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // Local Supabase and Next Server Actions share one development stack.
  // Serial workers keep cross-user write flows isolated and deterministic.
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], ...(browserChannel ? { channel: browserChannel } : {}) },
    },
  ],
  webServer: {
    command: `pnpm dev --webpack --port ${testPort}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    env: {
      ...process.env,
      AI_PROVIDER: "fake",
    },
  },
});
