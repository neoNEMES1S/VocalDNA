import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const widths = [320, 390, 768, 1024, 1280, 1440];
const paths = ["/", "/studio", "/results", "/search"];
async function fits(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
}
test("capture through worker, playback, report, retake", async ({ page }) => {
  test.setTimeout(45000);
  const outgoing: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST") outgoing.push(r.url());
  });
  await page.goto("/studio");
  await page.evaluate(() => {
    const get = navigator.mediaDevices.getUserMedia.bind(
      navigator.mediaDevices,
    );
    navigator.mediaDevices.getUserMedia = async (c) => {
      const stream = await get(c);
      Object.assign(window, { mic: stream });
      return stream;
    };
  });
  await page.getByLabel("Duration").selectOption("15");
  await page.getByText("Start recording").click();
  await expect(page.getByRole("status")).toHaveText("Recording", {
    timeout: 8000,
  });
  await expect(page.locator(".visual p")).toHaveText(/dBFS/);
  const before = await page.locator("canvas").evaluate((c) => c.toDataURL());
  await expect
    .poll(() =>
      page
        .locator("canvas")
        .evaluate((c, previous) => c.toDataURL() !== previous, before),
    )
    .toBe(true);
  await page.getByText("Pause", { exact: true }).click();
  await page.getByText("Resume").click();
  await expect(page.locator("audio")).toBeVisible({ timeout: 21000 });
  expect(await page.evaluate(() => Reflect.get(window, "mic").active)).toBe(
    false,
  );
  await page.locator("audio").evaluate((a) => a.play());
  await page.getByText("View report", { exact: true }).first().click();
  await expect(page.getByText(/RMS level/)).toBeVisible();
  await expect(page.getByText("Record for at least 15 seconds.")).toHaveCount(
    0,
  );
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await fits(page);
  }
  await expect(page.getByText("Your pitch fingerprint")).toBeVisible();
  await page.getByRole("slider", { name: /Replay from/ }).press("ArrowRight");
  await page.getByText("Play from here").click();
  await expect
    .poll(() => page.locator("audio").evaluate((a) => a.currentTime))
    .toBeGreaterThan(0);
  for (const height of [1350, 1920]) {
    await page
      .getByRole("combobox", { name: "Format" })
      .selectOption(String(height));
    const downloaded = page.waitForEvent("download");
    await page.getByText("Download PNG").click();
    const { readFile } = await import("node:fs/promises");
    const png = await readFile(await (await downloaded).path());
    expect(png.readUInt32BE(16)).toBe(1080);
    expect(png.readUInt32BE(20)).toBe(height);
  }
  await page.getByText("Playback tools").click();
  await page.getByRole("combobox", { name: "Speed" }).selectOption("0.75");
  await expect
    .poll(() => page.locator("audio").evaluate((a) => a.playbackRate))
    .toBe(0.75);
  await page.getByRole("slider", { name: /Treble/ }).press("ArrowLeft");
  await expect(page.getByText(/Treble · -1/)).toBeVisible();
  await page.getByText("Reset playback").click();
  await page.getByText("Save summary in tab").click();
  await expect(page.getByText("Summary saved")).toBeDisabled();
  await page.getByRole("link", { name: "Retake" }).click();
  await expect(page.getByText("Start recording")).toBeVisible();
  await page.getByRole("link", { name: "My DNA" }).click();
  await page.getByText("Clear summaries").click();
  await expect(page.getByText("My practice")).toHaveCount(0);
  expect(outgoing).toEqual([]);
});
test("responsive layouts, themes and RTL", async ({ page }) => {
  test.setTimeout(60000);
  for (const path of paths) {
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await fits(page);
      if ([320, 768, 1440].includes(width))
        await page.screenshot({
          path: "test-results/" + (path.slice(1) || "home") + width + ".png",
          fullPage: true,
        });
    }
    await page.getByLabel("Navigation language").selectOption("ur");
    await page.getByLabel("Light theme").click();
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await expect(page.locator(".app")).toHaveAttribute("dir", "rtl");
      await fits(page);
    }
    await page.getByLabel("Navigation language").selectOption("en");
    if (path === "/studio")
      await page.screenshot({ path: "test-results/light.png" });
    await page.getByLabel("Dark theme").click();
  }
});
test("axe WCAG A and AA checks", async ({ page }) => {
  for (const path of paths) {
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
    const violations = (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze()
    ).violations;
    expect
      .soft(
        violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        path,
      )
      .toEqual([]);
  }
});
test("demo gate, Unicode filters and keyboard", async ({ page }) => {
  await page.goto("/search");
  await expect(page.getByRole("searchbox")).toHaveCount(0);
  await page.getByText("Explore demo catalogue").focus();
  await page.keyboard.press("Enter");
  await page.getByRole("searchbox").fill("सतरंगा");
  await expect(page.locator(".track")).toHaveCount(1);
  await page.getByText("Punjabi", { exact: true }).click();
  await expect(page.getByRole("status")).toContainText("No matching");
  await page.getByText("All", { exact: true }).click();
  await page.locator(".track").click();
  await expect(page.getByText(/Demo selection/)).toBeVisible();
});
test("mic denial, no mic and unsupported browser", async ({ page }) => {
  await page.goto("/studio");
  for (const [name, hint] of [
    ["NotAllowedError", "denied"],
    ["NotFoundError", "No microphone"],
  ]) {
    await page.evaluate((name) => {
      navigator.mediaDevices.getUserMedia = async () => {
        throw new DOMException("", name);
      };
    }, name);
    await page.getByText("Start recording").click();
    await expect(page.locator("main").getByRole("alert")).toContainText(hint);
  }
  await page.evaluate(() =>
    Object.defineProperty(window, "MediaRecorder", { value: undefined }),
  );
  await page.getByText("Start recording").click();
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "support",
  );
});
test("reduced motion, release on navigation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/studio");
  await page.evaluate(() => {
    const get = navigator.mediaDevices.getUserMedia.bind(
      navigator.mediaDevices,
    );
    navigator.mediaDevices.getUserMedia = async (c) => {
      const stream = await get(c);
      Object.assign(window, { mic: stream });
      return stream;
    };
  });
  await page.getByText("Start recording").click();
  await expect(page.getByRole("status")).toHaveText("Get ready");
  const canvas = page.locator("canvas");
  const still = await canvas.evaluate((c) => c.toDataURL());
  await expect(page.locator(".visual p")).toHaveText(/dBFS/);
  expect(await canvas.evaluate((c) => c.toDataURL())).toEqual(still);
  await page.getByRole("link", { name: "Discover", exact: true }).click();
  await expect(page.locator(".hero")).toBeVisible();
  expect(await page.evaluate(() => Reflect.get(window, "mic").active)).toBe(
    false,
  );
});
test("cancel pending permission, then release late tracks", async ({
  page,
}) => {
  await page.goto("/studio");
  await page.evaluate(() => {
    const get = navigator.mediaDevices.getUserMedia.bind(
      navigator.mediaDevices,
    );
    navigator.mediaDevices.getUserMedia = async (c) => {
      await new Promise((resolve) => Object.assign(window, { allow: resolve }));
      const mic = await get(c);
      Object.assign(window, { mic });
      return mic;
    };
  });
  await page.getByText("Start recording").click();
  await page.getByText("Cancel").click();
  await page.evaluate(() => Reflect.get(window, "allow")());
  await expect
    .poll(() => page.evaluate(() => Reflect.get(window, "mic")?.active))
    .toBe(false);
  await expect(page.getByText("Start recording")).toBeVisible();
});
test("hidden tab interruption and short preview deletion", async ({ page }) => {
  await page.goto("/studio");
  await page.getByText("Start recording").click();
  await expect(page.getByRole("status")).toHaveText("Get ready");
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      value: true,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    Reflect.deleteProperty(document, "hidden");
  });
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "interrupted",
  );
  await page.getByText("Start recording").click();
  await expect(page.getByRole("status")).toHaveText("Recording");
  await expect(page.locator(".visual p")).toHaveText(/dBFS/);
  await page.waitForTimeout(900);
  await page.getByText("Stop recording").click();
  await expect(page.getByText("Record for at least 15 seconds.")).toBeVisible();
  await page.getByText("Delete take").click();
  await expect(page.locator("audio")).toHaveCount(0);
});
test("manual language and authorized prompter remain independent", async ({
  page,
}) => {
  await page.goto("/studio");
  await page.getByLabel("Navigation language").selectOption("ta");
  await page.reload();
  await expect(page.getByLabel("Navigation language")).toHaveValue("ta");
  await page.getByText("Microphone & recording language").click();
  await page
    .getByRole("combobox", { name: "Recording language" })
    .selectOption("বাংলা");
  await page.getByRole("button", { name: "Sing a song" }).click();
  await page.getByText("Sing with your own lyrics").click();
  await expect(page.locator("textarea")).toHaveCount(0);
  await page.getByRole("checkbox", { name: /I wrote/ }).check();
  await page.locator("textarea").fill("First\nSecond\nThird");
  await page.getByLabel(/First line/).press("ArrowRight");
  await page.getByText("Start recording").click();
  await expect(page.locator(".prompter")).toContainText("Second");
  await expect(page.locator(".prompter")).not.toContainText("First");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.locator(".prompter")).toContainText("2 / 2");
  await page.getByText("Cancel").click();
  await expect(
    page.getByRole("checkbox", { includeHidden: true, name: /I wrote/ }),
  ).not.toBeChecked();
});
test("privacy headers, navigation locales and small screens", async ({
  page,
}) => {
  const r = await page.goto("/");
  expect(r?.headers()["permissions-policy"]).toContain("microphone=(self)");
  expect(r?.headers()["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );
  await page.setViewportSize({ width: 320, height: 640 });
  for (const lang of ["en", "hi", "hi-Latn", "pa", "ur", "ta", "te", "bn"]) {
    await page.getByLabel("Navigation language").selectOption(lang);
    await expect(page.locator("nav")).toHaveAttribute("lang", lang);
    await fits(page);
  }
});
test("guided range selection sets the short exercise and cancels", async ({
  page,
}) => {
  await page.goto("/studio");
  await page.getByRole("button", { name: "Sing a song" }).click();
  await page.getByRole("checkbox", { name: /range exercise/ }).check();
  await expect(page.getByText("Sing with your own lyrics")).toHaveCount(0);
  await page.getByText("Start recording").click();
  await expect(page.getByText("Sing a song · 15s")).toBeVisible();
  await page.getByText("Cancel").click();
});
