import { defineConfig, devices } from '@playwright/test';

/**
 * The component library's browser tests: `elements/components/test/<tag>.e2e.ts`, each beside its
 * fixture page `<tag>.e2e.html`, served from source by Vite. `yarn test:elements`.
 */
const baseURL = 'http://localhost:5181/test/';

export default defineConfig({
  testDir: './elements/components/test',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL, trace: 'on-first-retry' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'vite --config elements/components/test/vite.config.ts',
    url: `${baseURL}fixture.css`,
    reuseExistingServer: !process.env.CI,
  },
});
