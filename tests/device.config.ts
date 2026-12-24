import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: ".",
  testMatch: "browser.spec.ts",
  workers: 2,
  projects: [
    {
      name: "static-chromium",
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
      name: "static-webkit",
      grepInvert: /@chromiumMic/,
      use: { browserName: "webkit" },
    },
    {
      name: "static-firefox",
      grepInvert: /@chromiumMic/,
      use: { browserName: "firefox" },
    },
  ],
  grep: /landing|capture through|authorized library|demo gate|silent stream|backing file|hidden tab/,
  use: { baseURL: "http://127.0.0.1:3156" },
  webServer: {
    stderr: "ignore",
    command:
      "python3 -m http.server 3156 --bind 127.0.0.1 --directory ../apps/web/out",
    url: "http://127.0.0.1:3156",
    reuseExistingServer: false,
  },
});
