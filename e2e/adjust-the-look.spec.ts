import { expect, test, type Locator, type Page } from "@playwright/test";
import { boxOf, button, details, mat, toy } from "./simulator";

const settings = (page: Page) => page.getByRole("dialog", { name: "Settings" });
const passage = (page: Page) => page.locator(".passage-text").first();
const choose = (page: Page, group: string, choice: string) =>
  settings(page).getByRole("group", { name: group }).getByRole("radio", { name: choice, exact: true }).check();
const styleOf = (target: Locator, property: string) =>
  target.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);

/** What a Learner would notice about a lesson, in values that can be compared. */
const lookOf = async (page: Page) => ({
  background: await styleOf(page.locator("body"), "background-color"),
  accent: await styleOf(button(page, "Continue to the challenge"), "background-color"),
  textSize: await styleOf(passage(page), "font-size"),
  font: await styleOf(passage(page), "font-family"),
  width: (await boxOf(passage(page))).width,
});

async function openLesson(page: Page) {
  await page.goto("/#/scaling-and-load-balancing/warm-up");
  await button(page, "Continue to the reading and video").click();
}

test("each setting changes the lesson at once, and survives a reload", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openLesson(page);
  await button(page, "Settings").click();
  await expect(settings(page).getByRole("radio", { name: "System" })).toBeChecked();

  let before = await lookOf(page);
  for (const [group, choice, changed] of [
    ["Mode", "Dark", "background"],
    ["Accent colour", "Sky", "accent"],
    ["Line width", "Narrow", "width"],
    ["Line width", "Wide", "width"],
    ["Text size", "Large", "textSize"],
    ["Reading font", "Dyslexia-friendly", "font"],
  ] as const) {
    await choose(page, group, choice);
    const after = await lookOf(page);
    expect(after[changed], `${group}: ${choice}`).not.toBe(before[changed]);
    before = after;
  }
  expect(before.font).toContain("OpenDyslexic");
  // The font has to come with the app, not from the Learner's computer.
  expect(await page.evaluate(async () => (await document.fonts.load('1rem "OpenDyslexic"')).length)).toBeGreaterThan(0);

  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(await lookOf(page)).toEqual(before);
  await button(page, "Settings").click();
  await expect(settings(page).getByRole("radio", { name: "Sky" })).toBeChecked();
});

for (const width of [1024, 1440]) {
  test(`a wider line is wider than the usual one at ${width} pixels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openLesson(page);
    await button(page, "Settings").click();
    const widths = [];
    for (const choice of ["Narrow", "Medium", "Wide"]) {
      await choose(page, "Line width", choice);
      widths.push((await boxOf(passage(page))).width);
    }
    expect(widths[1]).toBeGreaterThan(widths[0]!);
    expect(widths[2]).toBeGreaterThan(widths[1]!);
  });
}

test("the look follows the system until a mode is chosen", async ({ page }) => {
  const background = () => styleOf(page.locator("body"), "background-color");
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const light = await background();
  await page.emulateMedia({ colorScheme: "dark" });
  const dark = await background();
  expect(dark).not.toBe(light);

  await button(page, "Settings").click();
  await choose(page, "Mode", "Light");
  expect(await background()).toBe(light);
});

test("the course map and the Simulator follow the mode and theme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const map = page.locator(".course-map");
  const lightMap = await styleOf(map, "background-color");
  await button(page, "Settings").click();
  await choose(page, "Mode", "Dark");
  const darkMap = await styleOf(map, "background-color");
  expect(darkMap).not.toBe(lightMap);

  await page.keyboard.press("Escape");
  await expect(settings(page)).toBeHidden();
  await page.getByRole("link", { name: /Scaling and load balancing/ }).click();
  expect(await styleOf(mat(page), "background-color")).toBe(darkMap);

  const accent = () => styleOf(button(page, "Run traffic"), "background-color");
  const bubblegum = await accent();
  await button(page, "Settings").click();
  await choose(page, "Accent colour", "Grape");
  expect(await accent()).not.toBe(bubblegum);
});

test("saved settings that can't be read give the usual look", async ({ page }) => {
  await page.goto("/");
  for (const saved of ["{", '{"version":99,"mode":"dark"}', '{"version":1,"mode":"sepia"}']) {
    await page.evaluate((value) => localStorage.setItem("settings", value), saved);
    await page.reload();
    await button(page, "Settings").click();
    await expect(settings(page).getByRole("radio", { name: "System" })).toBeChecked();
  }
});

test("the Simulator's shortcuts wait while the settings are open", async ({ page }) => {
  await page.goto("/#/scaling-and-load-balancing/warm-up");
  await button(page, "Add server").click();
  await expect(details(page)).toBeVisible();

  await button(page, "Settings").click();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(toy(page, "Server 2")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(settings(page)).toBeHidden();
  await expect(details(page)).toBeVisible();

  await page.keyboard.press("ControlOrMeta+z");
  await expect(toy(page, "Server 2")).toHaveCount(0);
});

test("a chosen mode is set before the app loads, so the page doesn't flash", async ({ page }) => {
  await page.goto("/");
  await button(page, "Settings").click();
  await choose(page, "Mode", "Dark");

  await page.route("**/src/main.tsx", (route) => route.abort());
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
});

test("a tab that missed a change doesn't undo it", async ({ page, context }) => {
  await page.addInitScript(() => window.addEventListener("storage", (event) => event.stopImmediatePropagation(), true));
  await page.goto("/");
  const other = await context.newPage();
  await other.goto("/");
  await button(other, "Settings").click();
  await choose(other, "Mode", "Dark");

  await button(page, "Settings").click();
  await choose(page, "Accent colour", "Sky");
  await page.reload();
  await button(page, "Settings").click();
  await expect(settings(page).getByRole("radio", { name: "Dark" })).toBeChecked();
  await expect(settings(page).getByRole("radio", { name: "Sky" })).toBeChecked();
});

test("a choice that couldn't be saved outlasts another tab saving progress", async ({ page, context }) => {
  await page.addInitScript(() => (Storage.prototype.setItem = () => { throw new Error("full"); }));
  await page.goto("/");
  await button(page, "Settings").click();
  await choose(page, "Accent colour", "Sky");

  const other = await context.newPage();
  await other.goto("/#/scaling-and-load-balancing/warm-up");
  await button(other, "Continue to the reading and video").click();
  await expect(page.getByText("1 of 4 steps finished")).toBeVisible();
  await expect(settings(page).getByRole("radio", { name: "Sky" })).toBeChecked();
});
