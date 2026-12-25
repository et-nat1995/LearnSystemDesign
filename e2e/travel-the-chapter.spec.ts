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
  await expect(step(page, "Challenge")).toBeDisabled();

  await continueTo(page, "reading and video");
  await expect(heading(page)).toHaveText("Reading and video");
  await expect(heading(page)).toBeFocused();
  await expect(page.getByText("isn't built yet")).toBeVisible();
  await expect(step(page, "Warm-up")).toHaveAccessibleName(/Finished/);
});

test("progress survives a reload and leads back to the same step", async ({ page }) => {
  await page.goto("/");
  await chapter(page).click();
  await continueTo(page, "reading and video");
  await continueTo(page, "challenge");

  await page.reload();
  await expect(heading(page)).toHaveText("Challenge");
  await expect(step(page, "Reading and video")).toHaveAccessibleName(/Finished/);

  // Coming back later, without the step in the address.
  await page.goto("about:blank");
  await page.goto("/");
  await expect(chapter(page)).toContainText("2 of 4 steps finished");
  await chapter(page).click();
  await expect(heading(page)).toHaveText("Challenge");
});

test("finished steps can be revisited, and finishing the last one completes the chapter", async ({ page }) => {
  await page.goto("/");
  await chapter(page).click();
  await continueTo(page, "reading and video");
  await step(page, "Warm-up").click();
  await expect(page.getByRole("region", { name: "Simulator" })).toBeVisible();

  await continueTo(page, "reading and video");
  await continueTo(page, "challenge");
  await continueTo(page, "defence");
  await page.getByRole("button", { name: "Finish the chapter" }).click();
  await expect(heading(page)).toHaveText("Course map");
  await expect(chapter(page)).toContainText("4 of 4 steps finished");
});

test("a step that isn't open yet can't be reached by its address", async ({ page }) => {
  await page.goto("/#/scaling-and-load-balancing/defence");
  await expect(heading(page)).toHaveText("Course map");
});

for (const [problem, saved] of [
  ["isn't valid", "{"],
  ["has an unknown version", '{"version":99,"chapters":{}}'],
  ["has the wrong shape", '{"version":1,"chapters":{"scaling-and-load-balancing":{}}}'],
]) {
  test(`saved progress that ${problem} doesn't stop the app opening`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem("progress", value!), saved);
    await page.goto("/");
    await expect(chapter(page)).toContainText("0 of 4 steps finished");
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
