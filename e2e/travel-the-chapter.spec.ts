import { expect, test, type Page } from "@playwright/test";

const chapter = (page: Page) => page.getByRole("link", { name: /Scaling and load balancing/ });
const steps = (page: Page) => page.getByRole("navigation", { name: "Steps" });
const step = (page: Page, name: string) => steps(page).getByRole("link", { name });
const continueTo = (page: Page, name: string) => page.getByRole("button", { name: `Continue to the ${name}` }).click();
const heading = (page: Page) => page.getByRole("heading", { level: 1 });

test("the course map comes first, with later chapters coming soon", async ({ page }) => {
  await page.goto("/");

  await expect(heading(page)).toHaveText("Course map");
  await expect(chapter(page)).toContainText("0 of 4 steps finished");
  await expect(page.getByRole("link")).toHaveCount(1);
  await expect(page.getByRole("listitem").filter({ hasText: "Coming soon" })).not.toHaveCount(0);
});

test("the warm-up says it is meant to fail, and can be passed without beating it", async ({ page }) => {
  await page.goto("/");
  await chapter(page).click();

  await expect(page.getByText("meant to fail")).toBeVisible();
  await expect(step(page, "Warm-up")).toHaveAttribute("aria-current", "step");
  await expect(steps(page).getByText("Challenge")).toBeVisible();
  await expect(step(page, "Challenge")).toHaveCount(0);

  await continueTo(page, "reading and video");
  await expect(heading(page)).toHaveText("Why one server wasn't enough");
  await expect(heading(page)).toBeFocused();
  await expect(step(page, "Warm-up")).toHaveAccessibleName(/Finished/);
});

test("progress survives a reload and leads back to the same step", async ({ page }) => {
  await page.goto("/");
  await chapter(page).click();
  await continueTo(page, "reading and video");
  await continueTo(page, "challenge");

  await page.reload();
  await expect(heading(page)).toHaveText("The lunchtime rush");
  await expect(step(page, "Reading and video")).toHaveAccessibleName(/Finished/);

  // Coming back later, without the step in the address.
  await page.goto("about:blank");
  await page.goto("/");
  await expect(chapter(page)).toContainText("2 of 4 steps finished");
  await chapter(page).click();
  await expect(heading(page)).toHaveText("The lunchtime rush");
});

test("finished steps can be revisited, and finishing the last one completes the chapter", async ({ page }) => {
  await page.goto("/");
  await chapter(page).click();
  await continueTo(page, "reading and video");
  await step(page, "Warm-up").click();
  await expect(page.getByRole("region", { name: "Simulator" })).toBeVisible();

  // Looking back doesn't change where the course continues.
  await page.getByRole("link", { name: "Course map" }).click();
  await chapter(page).click();
  await expect(heading(page)).toHaveText("Why one server wasn't enough");
  await step(page, "Warm-up").click();

  await continueTo(page, "reading and video");
  await continueTo(page, "challenge");
  await continueTo(page, "defence");
  await page.getByRole("button", { name: "Finish the chapter" }).click();
  await expect(heading(page)).toHaveText("Course map");
  await expect(chapter(page)).toContainText("4 of 4 steps finished");
});

test("progress made in one tab reaches another", async ({ page, context }) => {
  await page.goto("/");
  const other = await context.newPage();
  await other.goto("/");
  await chapter(other).click();
  await continueTo(other, "reading and video");

  await expect(chapter(page)).toContainText("1 of 4 steps finished");
});

test("a step that isn't open yet can't be reached by its address", async ({ page }) => {
  await page.goto("/#/scaling-and-load-balancing/defence");
  await expect(heading(page)).toHaveText("Course map");
});

test("progress saved before stars existed is kept", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem("progress", '{"version":1,"finished":{"scaling-and-load-balancing":["warm-up","reading"]}}'),
  );
  await page.reload();

  await expect(chapter(page)).toContainText("2 of 4 steps finished");
  await expect(chapter(page)).toContainText("0 of 3 stars");
});

for (const [problem, saved] of [
  ["isn't valid", "{"],
  ["has an unknown version", '{"version":99,"finished":{}}'],
  ["has the wrong shape", '{"version":1,"finished":{"scaling-and-load-balancing":1}}'],
  ["has a design that can't be drawn", '{"version":3,"finished":{},"stars":{},"designs":{"scaling-and-load-balancing":{}},"defences":{}}'],
  ["has an impossible number of stars", '{"version":2,"finished":{},"stars":{"scaling-and-load-balancing":4}}'],
]) {
  test(`saved progress that ${problem} is set aside, not lost`, async ({ page }) => {
    await page.goto("/");
    await page.evaluate((value) => localStorage.setItem("progress", value!), saved);
    await page.reload();
    await expect(chapter(page)).toContainText("0 of 4 steps finished");

    await chapter(page).click();
    await continueTo(page, "reading and video");
    expect(await page.evaluate(() => localStorage.getItem("progress-unreadable"))).toBe(saved);
  });
}

test("on a narrow screen the steps are in a menu", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/");
  await chapter(page).click();
  await continueTo(page, "reading and video");

  await expect(step(page, "Warm-up")).toBeHidden();
  await page.getByRole("button", { name: "Step 2 of 4: Reading and video" }).click();
  await step(page, "Warm-up").click();
  await expect(step(page, "Warm-up")).toBeHidden();
  await expect(page.getByText("needs a wider screen")).toBeVisible();
});

test("steps finished while storage is full all count until the page closes", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.setItem("progress", '{"version":3,"finished":{},"stars":{},"designs":{},"defences":{}}');
    Storage.prototype.setItem = () => {
      throw new Error("full");
    };
  });
  await chapter(page).click();
  await continueTo(page, "reading and video");
  await continueTo(page, "challenge");
  await page.getByRole("link", { name: "Course map" }).click();
  await expect(chapter(page)).toContainText("2 of 4 steps finished");
});
