import { expect, test, type Page } from "@playwright/test";

const section = (page: Page, name: string) => page.getByRole("region", { name });

test.beforeEach(async ({ page }) => {
  await page.goto("/#/scaling-and-load-balancing/warm-up");
  await page.getByRole("button", { name: "Continue to the reading and video" }).first().click();
});

test("the lesson opens with the warm-up's failure and leads on to the challenge", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Why one server wasn't enough");
  await expect(page.getByRole("region").first()).toHaveAccessibleName("What went wrong in the warm-up");
  await expect(section(page, "What went wrong in the warm-up").getByRole("img", { name: /dropping requests/ })).toBeVisible();

  await page.getByRole("button", { name: "Continue to the challenge" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("The lunchtime rush");
});

test("every new term is explained beside the text that introduces it", async ({ page }) => {
  const passages = page.locator(".passage").filter({ has: page.locator("dfn") });
  await expect(passages).not.toHaveCount(0);

  for (const passage of await passages.all()) {
    const introduced = await passage.locator("dfn").allTextContents();
    const explained = await passage.getByRole("term").and(page.locator("dt")).allTextContents();
    expect(explained.map((term) => term.toLowerCase())).toEqual(introduced.map((term) => term.toLowerCase()));
  }
});

test("claims have sources the learner can open", async ({ page }) => {
  for (const name of ["What went wrong in the warm-up", "When to add servers", "What a load balancer does", "What they cost", "What the simulator simplifies"]) {
    await expect(section(page, name).getByRole("listitem").getByRole("link").first()).toHaveAttribute("href", /^https:/);
  }
});

for (const [screen, width] of [
  ["a phone", 360],
  ["a small laptop", 1024],
  ["a laptop", 1440],
] as const) {
  test(`the lesson fits ${screen} without scrolling sideways, one drawing per picture`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    for (const picture of await page.locator(".diagram").all()) await expect(picture.getByRole("img")).toHaveCount(1);
  });
}
