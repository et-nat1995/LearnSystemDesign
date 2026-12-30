import { expect, test, type Page } from "@playwright/test";
import { button, choose, connect, details, message, nextOffer, run } from "./simulator";

const targets = (page: Page) => page.getByRole("group", { name: "Targets" });
const timeToLive = (page: Page, seconds: number) => details(page).getByRole("radio", { name: `${seconds} s`, exact: true });

test("the caching chapter can be played from the warm-up to the defence", async ({ page }) => {
  test.slow(); // four full runs
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("link", { name: /Caching/ }).click();

  await run(page);
  await expect(message(page)).toContainText("The waiting line for the database filled up");
  await expect(message(page)).toContainText("A cache could answer repeat requests");
  await nextOffer(page).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Why more servers wouldn't help");
  await button(page, "Continue to the challenge").click();

  // Three servers that share a cache.
  await button(page, "Add cache").click();
  await button(page, "Add server").click();
  await connect(page, "Load balancer", "Server 3");
  await connect(page, "Server 3", "Database");
  for (const server of ["Server", "Server 2", "Server 3"]) await connect(page, server, "Cache");

  // Kept for too long, then not long enough.
  await choose(page, "Cache");
  await expect(timeToLive(page, 60)).toBeChecked();
  await run(page);
  await expect(targets(page).getByText("Missed: up to 60 seconds old")).toBeVisible();
  await expect(message(page)).toContainText("Try a shorter time to live");
  await timeToLive(page, 1).check();
  await expect(message(page)).toContainText("Answers in the cache now last 1 second");
  await run(page);
  await expect(message(page)).toContainText("Try a longer time to live");

  await timeToLive(page, 10).check();
  await button(page, "Undo").click();
  await expect(timeToLive(page, 1)).toBeChecked();
  await timeToLive(page, 10).check();
  await run(page);
  await expect(message(page)).toContainText("Challenge beaten with 3 stars");
  await expect(details(page)).toContainText("Hit rate78%");
  await nextOffer(page).click();

  await expect(page.getByRole("img", { name: /^Your design/ })).toHaveAccessibleName(/3 servers, 1 cache and 1 database/);
  await page.getByRole("textbox", { name: "Your defence" }).fill("Ten seconds is as old as the news may be.");
  await button(page, "Submit defence").click();
  await expect(page.getByRole("region", { name: "Model answer" })).toBeVisible();
  await button(page, "Finish the chapter").click();
  await expect(page.getByRole("link", { name: /Caching/ })).toContainText("4 of 4 steps finished");
  await expect(page.getByRole("link", { name: /Caching/ })).toContainText("3 of 3 stars");
});

// The queues lesson follows the same rules, so it is checked here too.
for (const chapter of ["caching", "queues"]) for (const width of [360, 1024, 1440]) {
  test(`the ${chapter} lesson explains its terms, cites its claims and fits ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`/#/${chapter}/warm-up`);
    await button(page, "Continue to the reading and video").first().click();

    const passages = page.locator(".passage").filter({ has: page.locator("dfn") });
    await expect(passages).not.toHaveCount(0);
    for (const passage of await passages.all()) {
      const introduced = (await passage.locator("dfn").allTextContents()).map((term) => term.toLowerCase());
      const explained = (await passage.locator("dt").allTextContents()).map((term) => term.toLowerCase());
      expect(explained).toEqual(introduced);
    }
    for (const source of await page.locator(".passage-notes a").all()) await expect(source).toHaveAttribute("href", /^https:/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
}
