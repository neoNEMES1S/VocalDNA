import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: ".",
  testMatch: "account.integration.ts",
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: "http://127.0.0.1:3144",
    launchOptions: {
      args: [
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
      ],
    },
  },
  webServer: {
    command: "npm run start -- -H 127.0.0.1 -p 3144",
    cwd: process.cwd(),
    url: "http://127.0.0.1:3144",
    reuseExistingServer: false,
  },
});
