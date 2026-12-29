import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { beatTheChallenge, button, toy } from "./simulator";

const chapter = (page: Page) => page.getByRole("link", { name: /Scaling and load balancing/ });
const dialog = (page: Page) => page.getByRole("dialog");

async function exportProgress(page: Page): Promise<string> {
  const download = page.waitForEvent("download");
  await button(page, "Export progress").click();
  expect((await download).suggestedFilename()).toBe("learn-system-design-progress.json");
  return (await download).path();
}

async function importFile(page: Page, file: string | { name: string; mimeType: string; buffer: Buffer }) {
  const chooser = page.waitForEvent("filechooser");
  await button(page, "Import progress").click();
  await (await chooser).setFiles(file);
}

test("exported progress can be restored after a reset, or in an empty browser", async ({ page, browser }) => {
  await beatTheChallenge(page);
  await page.getByRole("textbox", { name: "Your defence" }).fill("Four servers leave headroom.");
  await page.getByRole("link", { name: "Course map" }).click();
  await expect(chapter(page)).toContainText("3 of 4 steps finished");
  const file = await exportProgress(page);

  await button(page, "Reset progress").click();
  await dialog(page).getByRole("button", { name: "Reset progress" }).click();
  await expect(chapter(page)).toContainText("0 of 4 steps finished");
  await expect(chapter(page)).toContainText("0 of 3 stars");
  await page.reload();
  await expect(chapter(page)).toContainText("0 of 4 steps finished");

  // Starting over includes the designs left on the mat.
  await page.goto("/#/scaling-and-load-balancing/warm-up");
  await button(page, "Continue to the reading and video").click();
  await button(page, "Continue to the challenge").click();
  await expect(toy(page, "Server")).toBeVisible();
  await expect(toy(page, "Load balancer")).toHaveCount(0);

  const emptyBrowser = await browser.newContext();
  const other = await emptyBrowser.newPage();
  await other.goto("/");
  await importFile(other, file);
  // Nothing to replace, so nothing to confirm.
  await expect(chapter(other)).toContainText("3 of 4 steps finished");
  await expect(chapter(other)).toContainText("2 of 3 stars");
  await other.reload();
  await chapter(other).click();
  await expect(other.getByRole("textbox", { name: "Your defence" })).toHaveValue("Four servers leave headroom.");
  await expect(other.getByRole("img", { name: /^Your design/ })).toHaveAccessibleName(/4 servers/);
  await emptyBrowser.close();
});

/** Finishes the Warm-up, so that there is progress to lose. */
async function finishWarmUp(page: Page) {
  await page.goto("/#/scaling-and-load-balancing/warm-up");
  await button(page, "Continue to the reading and video").click();
  await page.getByRole("link", { name: "Course map" }).click();
  await expect(chapter(page)).toContainText("1 of 4 steps finished");
}

const fileOf = (text: string) => ({ name: "backup.json", mimeType: "application/json", buffer: Buffer.from(text) });
const twoSteps = fileOf('{"version":1,"finished":{"scaling-and-load-balancing":["warm-up","reading"]}}');

test("importing asks before it replaces progress", async ({ page }) => {
  await finishWarmUp(page);
  await importFile(page, twoSteps);
  await expect(dialog(page)).toHaveAccessibleName("Replace your progress?");
  await expect(dialog(page).getByRole("button", { name: "Cancel" })).toBeFocused();
  await dialog(page).getByRole("button", { name: "Cancel" }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(chapter(page)).toContainText("1 of 4 steps finished");

  // The same file can be chosen again.
  await importFile(page, twoSteps);
  await dialog(page).getByRole("button", { name: "Replace progress" }).click();
  await expect(chapter(page)).toContainText("2 of 4 steps finished");
  await expect(page.getByRole("status")).toHaveText("Your progress has been imported.");
});

test("resetting asks first, and Escape keeps the progress", async ({ page }) => {
  await finishWarmUp(page);
  await button(page, "Reset progress").click();
  await expect(dialog(page)).toHaveAccessibleName("Reset your progress?");
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  await expect(button(page, "Reset progress")).toBeFocused();
  await page.reload();
  await expect(chapter(page)).toContainText("1 of 4 steps finished");
});

for (const [problem, text] of [
  ["isn't JSON", "Shopping list"],
  ["is empty", ""],
  ["holds something else", '{"version":1,"mode":"dark"}'],
  ["comes from a newer version", '{"version":99,"finished":{}}'],
  ["is damaged", '{"version":3,"finished":{},"stars":{"scaling-and-load-balancing":7},"designs":{},"defences":{}}'],
] as const) {
  test(`a file that ${problem} is rejected, and progress is untouched`, async ({ page }) => {
    await finishWarmUp(page);
    const saved = () => page.evaluate(() => localStorage.getItem("progress"));
    const before = await saved();
    await importFile(page, fileOf(text));

    await expect(page.getByRole("status")).toContainText("Your progress hasn't changed.");
    await expect(dialog(page)).toHaveCount(0);
    await expect(chapter(page)).toContainText("1 of 4 steps finished");
    expect(await saved()).toBe(before);
  });
}

test("progress that can't be saved says so, and can still be exported", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new Error("full");
    };
  });
  await importFile(page, twoSteps);
  await expect(chapter(page)).toContainText("2 of 4 steps finished");
  await expect(page.getByRole("alert")).toContainText("can't save changes to your progress");
  expect(await readFile(await exportProgress(page), "utf8")).toContain("reading");
});

test("progress this tab hasn't heard about is exported, and isn't replaced without asking", async ({ page }) => {
  await page.goto("/");
  // The tab that saves gets no storage event, so the page still shows no progress.
  await page.evaluate(() =>
    localStorage.setItem("progress", '{"version":1,"finished":{"scaling-and-load-balancing":["warm-up"]}}'),
  );
  expect(await readFile(await exportProgress(page), "utf8")).toContain("warm-up");
  await importFile(page, twoSteps);
  await expect(dialog(page)).toHaveAccessibleName("Replace your progress?");
});
