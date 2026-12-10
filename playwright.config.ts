import { defineConfig, devices } from '@playwright/test'

// E2E na backendzie w profilu `e2e` (atrapa AI). Domyślnie przez Vite (:5173); E2E_URL=http://localhost:8080 sprawdza jeden JAR.
// PLAYWRIGHT_CHROMIUM: ścieżka do Chromium, gdy nie chcesz pobierać przeglądarki Playwrighta.
const executablePath = process.env.PLAYWRIGHT_CHROMIUM

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  use: {
    baseURL: process.env.E2E_URL ?? 'http://localhost:5173',
    locale: 'pl-PL',
    trace: 'retain-on-failure',
    launchOptions: executablePath ? { executablePath } : {},
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } }],
})
