import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/*.spec.ts",
  webServer: {
    command: "npm run preview -- --port 4173 --bypass-lock --strictPort --host 127.0.0.1",
    url: "http://127.0.0.1:4173",
  },
  use: {
    baseURL: "http://127.0.0.1:4173",
    permissions: ["clipboard-read", "clipboard-write"],
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  projects: [360, 1280].map((width) => ({
    name: String(width),
    use: { viewport: { width, height: 850 } },
  })),
});
