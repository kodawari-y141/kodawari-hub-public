import { defineConfig, devices } from '@playwright/test';

// E2E は Vite + Wrangler の dev サーバ 2 つを Playwright の webServer で並列起動する。
// D1 ローカル DB は globalSetup で毎回クリーンアップ (FR-023 / SC-004)。
// CI では retries=2 を許容し、95% 成功率 (SC-004) を達成する。
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.ts',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html']] : 'list',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  globalSetup: './e2e/support/reset-db.ts',
  webServer: [
    {
      command: 'corepack yarn workspace @kodawari-hub/backend dev',
      port: 8787,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: 'corepack yarn workspace @kodawari-hub/frontend dev -- --port 5173',
      port: 5173,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
