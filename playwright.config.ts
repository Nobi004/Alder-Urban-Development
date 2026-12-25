import { defineConfig } from "@playwright/test";

/**
 * Browser checks for the public site's motion.
 *
 * Needs a production build first (`npm run build`). Uses the installed Google
 * Chrome, so no browser download is needed. The server is pointed at a port
 * with no backend, so pages show the built-in fallback copy.
 */
const PORT = 3217;
const NO_BACKEND = "http://127.0.0.1:59999";

export default defineConfig({
  testDir: "tests/motion",
  fullyParallel: true,
  workers: 3,
  timeout: 45_000,
  reporter: [["list"]],
  outputDir: "evidence/playwright",
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    channel: "chrome",
    viewport: { width: 1280, height: 800 },
  },
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}/en`,
    reuseExistingServer: true,
    timeout: 60_000,
    env: { FASTAPI_URL: NO_BACKEND, FASTAPI_INTERNAL_URL: NO_BACKEND },
  },
});
