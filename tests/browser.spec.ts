import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const widths = [320, 390, 768, 1024, 1280, 1440];
const paths = ["/", "/discover", "/studio", "/results", "/search"];
async function fits(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
}
test("@chromiumMic capture through worker, playback, report, retake", async ({
  page,
}) => {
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
  await expect(page.getByText("Sound spectrum")).toBeVisible();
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
  await page.getByText("Practise a steady note").click();
  await expect(
    page.getByText(/Stop if uncomfortable. Pitch shifts/),
  ).toBeVisible();
  await page.getByText("Save summary in tab").click();
  await expect(page.getByText("Summary saved")).toBeDisabled();
  await page.getByRole("link", { name: "Retake" }).click();
  await expect(page.getByText("Start recording")).toBeVisible();
  await page.getByRole("link", { name: "My DNA" }).click();
  await page.getByText("Clear summaries").click();
  await expect(page.getByText("My practice")).toHaveCount(0);
  expect(outgoing).toEqual([]);
});
test("landing keeps recording and privacy in view", async ({ page }) => {
  await page.goto("/");
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1280, 720],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await fits(page);
    await expect(
      page.getByRole("button", { name: "Start recording" }),
    ).toBeInViewport({ ratio: 1 });
    await expect(page.locator(".privacy")).toBeInViewport({ ratio: 1 });
    await expect(page.locator("nav")).toBeHidden();
  }
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("link", { name: "Recording settings" }).click();
  await expect(page.getByLabel("Duration")).toBeVisible();
});
test("@chromiumMic landing records and retakes in place", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Start recording").click();
  await expect(page.getByRole("status")).toHaveText("Recording", {
    timeout: 8000,
  });
  await page.waitForTimeout(1100);
  await page.getByText("Stop recording").click();
  await page.getByText("Retake").click();
  await expect(page.getByText("Start recording")).toBeVisible();
  await expect(page).toHaveURL("/");
});
test("@chromiumMic landing lyrics preview, manual and timed lines", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByText("+ Add lyrics").click();
  await page.getByLabel("Lyrics", { exact: true }).fill("First\nSecond");
  await page.getByText("Show lyrics").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("checkbox").check();
  await page.getByText("Show lyrics").click();
  const current = page.locator(".prompter [aria-live]");
  await page.getByText("Next", { exact: true }).click();
  await expect(current).toHaveText("Second");
  await page.getByText("Edit lyrics").click();
  await page
    .getByLabel("Lyrics", { exact: true })
    .fill("[00:00] First\n[00:31] Second");
  await page.getByText("Show lyrics").click();
  await expect(page.getByRole("dialog").getByRole("alert")).toBeVisible();
  await page
    .getByLabel("Lyrics", { exact: true })
    .fill("[00:00] First\n[00:01] Second");
  await page.getByText("Show lyrics").click();
  await expect(current).toHaveText("First");
  await page.getByText("Start recording").click();
  await expect(current).toHaveText("Second", { timeout: 8500 });
  await expect(page.getByText("Stop recording")).toBeInViewport({ ratio: 1 });
  await page.getByText("Stop recording").click();
  await page.getByText("Retake").click();
  await page.getByText("Edit lyrics").click();
  await page.getByText("Clear lyrics").click();
  await expect(current).toHaveCount(0);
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
          path:
            "test-results/" +
            test.info().project.name +
            "-" +
            (path.slice(1) || "home") +
            width +
            ".png",
          fullPage: true,
        });
    }
    if (path === "/")
      await page.getByRole("button", { name: "Settings" }).click();
    await page.getByLabel("Navigation language").selectOption("ur");
    await page.getByLabel("Light theme").click();
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await expect(page.locator(".app")).toHaveAttribute("dir", "rtl");
      await fits(page);
    }
    await page.getByLabel("Navigation language").selectOption("en");
    if (path === "/studio")
      await page.screenshot({
        path: "test-results/" + test.info().project.name + "-light.png",
      });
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
test("@chromiumMic reduced motion, release on navigation", async ({ page }) => {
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
test("@chromiumMic cancel pending permission, then release late tracks", async ({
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
test("@chromiumMic hidden tab interruption and short preview deletion", async ({
  page,
}) => {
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
  await page.getByText("Mix & export audio").click();
  await page
    .getByRole("slider", { name: /Room reflections/ })
    .press("ArrowRight");
  await page.getByText("Render preview").click();
  await expect(page.getByLabel("Edited audio preview")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByText("Download audio · WAV").click();
  const { readFile } = await import("node:fs/promises");
  const bytes = await readFile(await (await download).path());
  expect(bytes.subarray(0, 4).toString()).toBe("RIFF");
  expect(bytes.length).toBeGreaterThan(44);
  await page.getByText("Reset mix").click();
  await expect(page.getByLabel("Edited audio preview")).toHaveCount(0);
  await page.getByText("Listen together").click();
  await page
    .getByRole("combobox", { name: "My intended delivery" })
    .selectOption("Calm");
  await expect(page.getByText("Hand to listener")).toBeDisabled();
  await page.getByRole("checkbox", { name: /let this listener/ }).check();
  await page.getByText("Hand to listener").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator("audio")).toHaveCount(0);
  await dialog.getByRole("checkbox").check();
  await dialog
    .getByRole("combobox", { name: "Delivery" })
    .selectOption("Unsure");
  await dialog.getByRole("combobox", { name: "Energy" }).selectOption("2");
  await dialog.getByText("Show my response").click();
  await expect(page.getByText(/They heard Unsure/)).toBeVisible();
  await page.getByText("Withdraw & erase response").click();
  await expect(page.getByText(/They heard Unsure/)).toHaveCount(0);
  await page.getByText("Delete take").click();
  await expect(page.locator("audio")).toHaveCount(0);
});
test("@chromiumMic manual language and authorized prompter remain independent", async ({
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
  await page.getByRole("button", { name: "Settings" }).click();
  for (const lang of [
    "en",
    "hi",
    "hi-Latn",
    "pa",
    "ur",
    "ta",
    "te",
    "bn",
    "mr",
    "gu",
    "ml",
    "kn",
    "es",
    "ko",
    "ja",
    "ar",
    "fr",
    "zh",
    "pt",
    "de",
    "it",
  ]) {
    await page.getByLabel("Navigation language").selectOption(lang);
    await expect(page.locator("nav")).toHaveAttribute("lang", lang);
    await fits(page);
  }
});
test("@chromiumMic guided range selection sets the short exercise and cancels", async ({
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

// Exercise each browser's own encoder and decoder without opening a hardware mic.
test("silent stream round trip and revoke", async ({ page }) => {
  await page.goto("/studio");
  await page.evaluate(() => {
    const button = document.createElement("button");
    button.textContent = "Initialize silent fixture";
    document.body.prepend(button);
    button.onclick = async () => {
      const ctx = new AudioContext();
      const dest = ctx.createMediaStreamDestination();
      const silence = ctx.createConstantSource();
      silence.offset.value = 0;
      silence.connect(dest);
      silence.start();
      await ctx.resume();
      Object.assign(window, { silent: dest.stream, fixture: ctx });
      navigator.mediaDevices.getUserMedia = async () => dest.stream;
      button.remove();
    };
  });
  await page.getByText("Initialize silent fixture").click();
  await page.waitForFunction(() => !!Reflect.get(window, "fixture"), null, {
    timeout: 5000,
  });
  await page.getByText("Start recording").click();
  await expect(page.getByRole("status")).toHaveText("Recording", {
    timeout: 8000,
  });
  await page.waitForTimeout(1500);
  await page.getByText("Stop recording").click();
  await expect(page.getByText("Record for at least 15 seconds.")).toBeVisible();
  expect(await page.evaluate(() => Reflect.get(window, "silent").active)).toBe(
    false,
  );
  const url = await page.locator("audio").evaluate((a) => a.src);
  await page.getByText("Mix & export audio").click();
  await page
    .getByRole("slider", { name: /Room reflections/ })
    .press("ArrowRight");
  await page.getByText("Render preview").click();
  await expect(page.getByLabel("Edited audio preview")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByText("Download audio · WAV").click();
  const { readFile } = await import("node:fs/promises");
  const bytes = await readFile(await (await download).path());
  expect(bytes.subarray(0, 4).toString()).toBe("RIFF");
  expect(bytes.length).toBeGreaterThan(44);
  await page.getByText("Reset mix").click();
  await expect(page.getByLabel("Edited audio preview")).toHaveCount(0);
  await page.getByText("Listen together").click();
  await page
    .getByRole("combobox", { name: "My intended delivery" })
    .selectOption("Calm");
  await expect(page.getByText("Hand to listener")).toBeDisabled();
  await page.getByRole("checkbox", { name: /let this listener/ }).check();
  await page.getByText("Hand to listener").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator("audio")).toHaveCount(0);
  await dialog.getByRole("checkbox").check();
  await dialog
    .getByRole("combobox", { name: "Delivery" })
    .selectOption("Unsure");
  await dialog.getByRole("combobox", { name: "Energy" }).selectOption("2");
  await dialog.getByText("Show my response").click();
  await expect(page.getByText(/They heard Unsure/)).toBeVisible();
  await page.getByText("Withdraw & erase response").click();
  await expect(page.getByText(/They heard Unsure/)).toHaveCount(0);
  await page.getByText("Delete take").click();
  await expect
    .poll(() =>
      page.evaluate(async (u) => {
        try {
          await fetch(u);
          return false;
        } catch {
          return true;
        }
      }, url),
    )
    .toBe(true);
});

test("@chromiumMic cancel during decode never resurrects a take", async ({
  page,
}) => {
  await page.goto("/studio");
  await page.evaluate(() => {
    const decode = OfflineAudioContext.prototype.decodeAudioData;
    OfflineAudioContext.prototype.decodeAudioData = async function (input) {
      await new Promise((resolve) =>
        Object.assign(window, { releaseDecode: resolve }),
      );
      const data = await decode.call(this, input);
      Object.assign(window, { decoded: true });
      return data;
    };
  });
  await page.getByText("Start recording").click();
  await expect(page.getByRole("status")).toHaveText("Recording");
  await page.waitForTimeout(600);
  await page.getByText("Stop recording").click();
  await page.waitForFunction(() => !!Reflect.get(window, "releaseDecode"));
  await page.getByText("Cancel").click();
  await page.evaluate(() => Reflect.get(window, "releaseDecode")());
  await page.waitForFunction(() => Reflect.get(window, "decoded"));
  await expect(page.getByText("Start recording")).toBeVisible();
  await expect(page.locator("audio")).toHaveCount(0);
});
test("optional metadata search protects local queries and handles busy responses", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Search songs for lyrics").click();
  const consent = page.getByLabel(/Send search text/);
  test.skip(
    !(await consent.count()),
    "Non-commercial metadata lookup disabled",
  );
  const requests: string[] = [];
  await page.route("**/api/recordings", (route) => {
    requests.push(route.request().postData() || "");
    return route.fulfill({
      status: requests.length === 1 ? 503 : 200,
      json:
        requests.length === 1
          ? { retry: 1 }
          : {
              items: [
                {
                  id: "012345",
                  title: "शीर्षक",
                  artist: "Test artist",
                  version: "Test version",
                  language: "hin",
                },
              ],
            },
    });
  });
  await page.getByLabel("Song name").fill("private");
  await page.waitForTimeout(650);
  expect(requests).toHaveLength(0);
  await page.getByLabel("Song name").fill("शीर्षक");
  await consent.check();
  await expect(page.getByText(/Retrying/)).toBeVisible();
  await page.getByRole("button", { name: /Test artist/ }).click();
  expect(requests).toEqual(Array(2).fill(JSON.stringify({ query: "शीर्षक" })));
  await expect(page.locator("h1")).toContainText("Test artist");
  await expect(
    page.getByText(/Lyrics unavailable for this title/),
  ).toBeVisible();
  await expect(page.locator(".prompter")).toHaveCount(0);
  await page.getByText("+ Add lyrics").click();
  await page.getByLabel("Lyrics", { exact: true }).fill("Line one\nLine two");
  await page.getByRole("dialog").getByRole("checkbox").check();
  await page.getByText("Show lyrics").click();
  await page.getByLabel("Search songs for lyrics").click();
  await consent.check();
  await page.getByLabel("Song name").fill("शीर्षक");
  await page.getByRole("button", { name: /Test artist/ }).click();
  await expect(page.locator(".prompter [aria-live]")).toHaveText("Line one");
});
test("authorized library, explicit sections and private removal", async ({
  page,
}) => {
  await page.goto("/search");
  await page.setViewportSize({ width: 320, height: 800 });
  await page.getByText("Add your song").click();
  await expect(page.locator("input[type=file]")).toHaveCount(0);
  await page.getByRole("checkbox").check();
  await page.getByLabel("Title", { exact: true }).fill("शीर्षक");
  await page.getByLabel("Album", { exact: true }).fill("Collection");
  await page.getByLabel("Length in seconds without audio").fill("65");
  await page.getByLabel("Timed lines").fill("[00:20] One\n[00:22] Two");
  await page.getByLabel("Sections in seconds").fill("20-55 Hook");
  await fits(page);
  await page.getByText("Add to songbook").click();
  await page.getByRole("link", { name: "VocalDNA", exact: true }).click();
  await page.getByLabel("Search songs for lyrics").click();
  await page.getByLabel("Song name").fill("शीर्षक");
  await page.getByLabel("Song name").press("Enter");
  await expect(page.locator(".prompter [aria-live]")).toHaveText("One");
  await expect(page.locator(".prompter")).toContainText("Two");
  await page.getByText(/Choose lines or section/).click();
  await page.getByLabel("Duration").selectOption("15");
  await page.getByLabel("First line").selectOption("1");
  await expect(page.locator(".prompter [aria-live]")).toHaveText("Two");
  await page.getByRole("button", { name: "Hook", exact: true }).click();
  await expect(page.locator(".prompter [aria-live]")).toHaveText("One");
  await expect(page.getByLabel("Duration")).toHaveValue("35");
  await fits(page);
  await page.getByText(/Choose lines or section/).click();
  await page.getByLabel("Search songs for lyrics").click();
  await page.getByRole("link", { name: "Manage songbook" }).click();
  await page.getByLabel("Search songbook").fill("collection");
  await page.getByRole("link", { name: "Practice", exact: true }).click();
  await page.getByRole("button", { name: "Hook", exact: true }).click();
  await expect(page.getByText(/20–55 s/)).toBeVisible();
  await fits(page);
  await page.getByRole("link", { name: "Search", exact: true }).click();
  await page.getByRole("button", { name: /Remove शीर्षक/ }).click();
  await expect(page.getByLabel("Search songbook")).toHaveCount(0);
});

test("@chromiumMic backing file follows supplied cues and pauses", async ({
  page,
}) => {
  // Silent PCM container exercises file decoding only. No song recording in the tests.
  const wav = Buffer.alloc(44 + 16000 * 2 * 20);
  wav.write("RIFF");
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(16000, 24);
  wav.writeUInt32LE(32000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(wav.length - 44, 40);
  await page.goto("/search");
  await page.getByText("Add your song").click();
  await page.getByRole("checkbox").check();
  await page.getByLabel("Title", { exact: true }).fill("Silence test");
  await page
    .getByLabel("Optional backing audio")
    .setInputFiles({ name: "silent.wav", mimeType: "audio/wav", buffer: wav });
  await page
    .getByLabel("Timed lines")
    .fill("[00:00] First\n[00:01] Second\n[00:03] Third");
  await page.getByText("Add to songbook").click();
  await page.getByRole("link", { name: "Practice", exact: true }).click();
  await page.getByRole("checkbox", { name: /Play my backing/ }).check();
  await page.getByText("Start recording").click();
  await expect(page.locator(".prompter [aria-live]")).toHaveText("Second", {
    timeout: 8000,
  });
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.waitForTimeout(2100);
  await expect(page.locator(".prompter [aria-live]")).toHaveText("Second");
  await page.getByText("Resume", { exact: true }).click();
  await expect(page.locator(".prompter [aria-live]")).toHaveText("Third");
  await page.getByText("Stop recording").click();
  await expect(page.locator("audio")).toBeVisible();
});
