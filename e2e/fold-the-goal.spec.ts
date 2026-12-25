import { expect, test, type Page } from "@playwright/test";
import { boxOf, button, clearArea, details, message, toy } from "./simulator";

const goal = (page: Page) => page.getByRole("region", { name: "Goal" });
const fold = (page: Page) => goal(page).getByRole("button", { name: "Goal details" });
const group = (page: Page, name: string) => goal(page).getByRole("group", { name });
const note = (page: Page) => goal(page).getByText("A food ordering app gets busy");
const hint = (page: Page) => goal(page).getByRole("button", { name: /hint/ });

const roomy = { width: 1440, height: 900 };
const small = { width: 1024, height: 768 };

async function openWarmUp(page: Page) {
  await page.goto("/#/scaling-and-load-balancing/warm-up");
}

async function openChallenge(page: Page) {
  await openWarmUp(page);
  await button(page, "Continue to the reading and video").click();
  await button(page, "Continue to the challenge").click();
}

async function expectOpen(page: Page) {
  await expect(fold(page)).toHaveAttribute("aria-expanded", "true");
  await expect(group(page, "Expected traffic")).toBeVisible();
  await expect(group(page, "Stars").getByRole("listitem")).toHaveCount(3);
  await expect(note(page)).toBeVisible();
  await expect(hint(page)).toBeVisible();
}

/** Folded in the Challenge: the title, Targets, Budget and Stars. */
async function expectFolded(page: Page) {
  await expect(fold(page)).toHaveAttribute("aria-expanded", "false");
  await expect(goal(page).getByRole("heading", { level: 1 })).toBeVisible();
  for (const name of ["Targets", "Budget", "Stars"]) await expect(group(page, name)).toBeVisible();
  await expect(group(page, "Stars")).toContainText("Best so far: 0 of 3 stars");
  await expect(group(page, "Stars").getByRole("listitem")).toHaveCount(0);
  await expect(group(page, "Expected traffic")).toBeHidden();
  await expect(note(page)).toBeHidden();
  await expect(hint(page)).toBeHidden();
}

test("folding the goal gives its room to the clear area, and opening takes it back", async ({ page }) => {
  await page.setViewportSize(roomy);
  await openChallenge(page);
  await expectOpen(page);
  const before = await boxOf(clearArea(page));

  await fold(page).click();
  await expectFolded(page);
  const folded = await boxOf(clearArea(page));
  expect(folded.x).toBeLessThan(before.x);
  expect(folded.width - before.width).toBeCloseTo(before.x - folded.x, 0);

  await fold(page).click();
  await expectOpen(page);
  expect(await boxOf(clearArea(page))).toEqual(before);
});

for (const { width, open } of [
  { width: 1280, open: true },
  { width: 1279, open: false },
]) {
  test(`at ${width} pixels the goal starts ${open ? "open" : "folded"}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await openChallenge(page);
    await (open ? expectOpen(page) : expectFolded(page));
  });
}

test("on a small laptop, the folded summary fits without scrolling", async ({ page }) => {
  await page.setViewportSize(small);
  await openChallenge(page);
  await expectFolded(page);
  expect(await goal(page).evaluate((panel) => panel.scrollHeight - panel.clientHeight)).toBe(0);
});

test("the warm-up folds to only its title", async ({ page }) => {
  await page.setViewportSize(small);
  await openWarmUp(page);
  await expect(fold(page)).toHaveAttribute("aria-expanded", "false");
  await expect(goal(page)).toHaveText("One server, rising traffic Goal details", { useInnerText: true });
  await expect(goal(page).getByText("meant to fail")).toBeHidden();
  await fold(page).click();
  await expect(goal(page).getByText("meant to fail")).toBeVisible();
});

for (const [name, viewport, expanded] of [
  ["open", roomy, "true"],
  ["folded", small, "false"],
] as const) {
  test(`a goal that starts ${name} stays ${name} through selecting, running and resizing`, async ({ page }) => {
    await page.clock.install();
    await page.setViewportSize(viewport);
    await openChallenge(page);
    await toy(page, "Server").click();
    await expect(details(page)).toBeVisible();
    await expect(fold(page)).toHaveAttribute("aria-expanded", expanded);

    const before = await boxOf(clearArea(page));
    await button(page, "Run traffic").click();
    await page.clock.runFor(25_000);
    await expect(button(page, "Run again")).toBeVisible();
    await expect(message(page)).toContainText("requests were dropped");
    await expect(fold(page)).toHaveAttribute("aria-expanded", expanded);
    await expect(group(page, "Targets").getByText("Missed")).toHaveCount(2);
    await expect(group(page, "Budget")).toContainText("Within budget");
    // Verdicts make no difference to the room the panel takes up.
    const after = await boxOf(clearArea(page));
    expect([after.x, after.width]).toEqual([before.x, before.width]);

    // The verdicts are there the other way round too.
    await fold(page).click();
    await expect(group(page, "Targets").getByText("Missed")).toHaveCount(2);
    await expect(group(page, "Budget").getByText("Within budget")).toBeVisible();
    await fold(page).click();

    await page.setViewportSize(viewport === roomy ? small : roomy);
    await expect(fold(page)).toHaveAttribute("aria-expanded", expanded);
  });

  test(`a warm-up run leaves a goal that starts ${name} as it was`, async ({ page }) => {
    await page.clock.install();
    await page.setViewportSize(viewport);
    await openWarmUp(page);
    await button(page, "Run traffic").click();
    await page.clock.runFor(25_000);
    await expect(button(page, "Run again")).toBeVisible();
    await expect(fold(page)).toHaveAttribute("aria-expanded", expanded);
  });
}

test("the keyboard folds and opens the goal, and keeps its place", async ({ page }) => {
  await page.setViewportSize(roomy);
  await openChallenge(page);
  await expect(goal(page).getByRole("heading", { level: 1 })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(fold(page)).toBeFocused();

  await page.keyboard.press("Enter");
  await expectFolded(page);
  await expect(fold(page)).toBeFocused();
  // Hidden hints are out of reach.
  await page.keyboard.press("Tab");
  await expect(goal(page).locator(":focus")).toHaveCount(0);
  await page.keyboard.press("Shift+Tab");

  await page.keyboard.press("Space");
  await expectOpen(page);
  await expect(fold(page)).toBeFocused();
});

test("hints that were shown are still there after folding and opening", async ({ page }) => {
  await page.setViewportSize(roomy);
  await openChallenge(page);
  const hints = goal(page).getByRole("region", { name: "Hints" }).getByRole("listitem");
  await button(page, "Show a hint").click();
  await button(page, "Show another hint").click();

  await fold(page).click();
  await expect(hints).toHaveCount(0);
  await fold(page).click();
  await expect(hints).toHaveCount(2);
});

test("the choice isn't saved between visits", async ({ page }) => {
  await page.setViewportSize(roomy);
  await openChallenge(page);
  await fold(page).click();
  await page.reload();
  await expectOpen(page);
});

test("below 1024 pixels the note shows, with nothing to fold", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 768 });
  await openChallenge(page);
  await expect(note(page)).toBeVisible();
  await expect(page.getByText("needs a wider screen")).toBeVisible();
  await expect(fold(page)).toBeHidden();
  await expect(group(page, "Targets")).toBeHidden();

  // The step opened narrow, so it opened folded.
  await page.setViewportSize(roomy);
  await expectFolded(page);
});
