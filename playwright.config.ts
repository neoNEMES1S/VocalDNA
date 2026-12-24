import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 2,
  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",
        launchOptions: {
          args: [
            "--use-fake-device-for-media-stream",
            "--use-fake-ui-for-media-stream",
          ],
        },
      },
    },
    {
      name: "firefox",
      grepInvert: /@chromiumMic/,
      use: { browserName: "firefox" },
    },
    {
      name: "webkit",
      grepInvert: /@chromiumMic/,
      use: { browserName: "webkit" },
    },
  ],
  use: {
    baseURL: "http://127.0.0.1:3133",
  },
  webServer: {
    command: "npm run start -- -H 127.0.0.1 -p 3133",
    url: "http://127.0.0.1:3133",
    reuseExistingServer: false,
  },
});
