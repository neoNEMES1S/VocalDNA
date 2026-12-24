import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
test("opt-in server account, private summary and revocable link", async ({
  page,
  context,
}) => {
  const calls: string[] = [];
  page.on("request", (req) => {
    if (req.url().includes("/account-api/")) calls.push(req.method());
  });
  await page.goto("/studio");
  await page.getByLabel("Duration").selectOption("15");
  await page.getByText("Start recording").click();
  await page
    .getByRole("link", { name: "View report" })
    .first()
    .click({ timeout: 26000 });
  const handle = randomUUID().slice(0, 8);
  const password = randomUUID();
  await page.getByLabel("Handle").fill(handle);
  await page.getByLabel("Passphrase").fill(password);
  expect(calls).toEqual([]);
  await page.getByText("Create test account").click();
  const save = page.getByRole("button", { name: "Save to account" });
  await expect(save).toBeDisabled();
  await page.getByRole("checkbox", { name: /Save this mode/ }).check();
  await save.click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Create link" }).click();
  const url = await page.getByLabel(/Anyone with this link/).inputValue();
  const other = await context.newPage();
  await other.goto(url);
  await other.getByText("View shared numbers").click();
  await expect(other.getByText(/Shared by the sender/)).toBeVisible();
  await page.getByText("Revoke links").click();
  await expect(page.getByLabel(/Anyone with this link/)).toHaveCount(0);
  await other.reload();
  await other.getByText("View shared numbers").click();
  await expect(other.getByText(/no longer available/)).toBeVisible();
  await page.getByText("Delete account", { exact: true }).click();
  await page.getByText("Permanently delete account and history").click();
  await expect(page.getByText("Create test account")).toBeVisible();
});
