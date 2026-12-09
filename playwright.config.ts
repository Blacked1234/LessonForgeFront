import { defineConfig, devices } from '@playwright/test'

// E2E na backendzie w profilu `e2e` (atrapa AI) i zbudowanym froncie serwowanym przez Vite preview z proxy /api.
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  use: {
    baseURL: 'http://localhost:5173',
    viewport: { width: 1280, height: 800 },
    locale: 'pl-PL',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } }],
})
