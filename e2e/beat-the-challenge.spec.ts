import { expect, test, type Page } from "@playwright/test";
import { button, connect, message, nextOffer, toy } from "./simulator";

const targets = (page: Page) => page.getByRole("group", { name: "Targets" });
const budget = (page: Page) => page.getByRole("group", { name: "Budget" });
const stars = (page: Page) => page.getByRole("group", { name: "Stars" });

async function openChallenge(page: Page) {
  await page.goto("/#/scaling-and-load-balancing/warm-up");
  await button(page, "Continue to the reading and video").click();
  await button(page, "Continue to the challenge").click();
}

/** Turns the first design into this many servers behind a load balancer. */
async function balance(page: Page, servers: number) {
  await toy(page, "Clients").click();
  await button(page, "Disconnect the clients from the server").click();
  await button(page, "Add load balancer").click();
  await connect(page, "Clients", "Load balancer");
  await connect(page, "Load balancer", "Server");
  for (let i = 2; i <= servers; i++) await addServer(page, i);
}

async function addServer(page: Page, number: number) {
  await button(page, "Add server").click();
  await connect(page, "Load balancer", `Server ${number}`);
  await connect(page, `Server ${number}`, "Database");
}

async function run(page: Page) {
  await button(page, "Run traffic").click();
  await page.clock.runFor(25_000);
  await expect(button(page, "Run again")).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await openChallenge(page);
});

test("the goal is shown before the first run, and each target is judged after it", async ({ page }) => {
  await expect(page.getByRole("group", { name: "Expected traffic" })).toContainText("peaks at 1,800");
  await expect(targets(page).getByRole("listitem")).toHaveText([
    "Response time stays at 400 ms or less",
    "No more than 1% of requests are dropped",
  ]);
  await expect(budget(page)).toContainText("$380");
  await expect(stars(page)).toContainText("$320 or less");
  await expect(stars(page)).toContainText("$270 or less");

  await run(page);
  await expect(targets(page).getByText("Missed")).toHaveCount(2);
  await expect(budget(page)).toContainText("Within budget");
  await expect(message(page)).toContainText("requests were dropped");
  await expect(nextOffer(page)).toBeHidden();

  // A result belongs to the design that was run.
  await button(page, "Add server").click();
  await expect(targets(page).getByText("Missed")).toHaveCount(0);
});

test("a design over the budget doesn't win, even if it meets every target", async ({ page }) => {
  await balance(page, 4);
  await button(page, "Add database").click();
  await run(page);

  await expect(targets(page).getByText("Met")).toHaveCount(2);
  await expect(budget(page)).toContainText("$30 over budget");
  await expect(message(page)).toContainText("over budget");
  await expect(stars(page)).toContainText("0 of 3 stars");
  await expect(nextOffer(page)).toBeHidden();
});

test("a beaten challenge offers the next step, which finishes this one and opens it", async ({ page }) => {
  await balance(page, 4);
  await run(page);
  await expect(message(page)).toContainText("Challenge beaten");

  const next = nextOffer(page);
  await expect(next).toHaveText("Continue to the defence");
  await expect(button(page, "Run again")).toBeFocused();
  await next.click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Defence");
  await expect(page.getByRole("navigation", { name: "Steps" }).getByRole("link", { name: "Challenge" })).toHaveAccessibleName(/Finished/);
});

test("hints appear one at a time, until there are no more", async ({ page }) => {
  const hints = page.getByRole("region", { name: "Hints" });
  await expect(hints.getByRole("listitem")).toHaveCount(0);
  await button(page, "Show a hint").click();
  await expect(hints.getByRole("listitem")).toHaveCount(1);
  await button(page, "Show another hint").click();
  await button(page, "Show another hint").click();
  await expect(hints.getByRole("listitem")).toHaveCount(3);
  await expect(button(page, "No more hints")).toBeDisabled();
});

test("beating the challenge earns stars, and a worse result later doesn't take them away", async ({ page }) => {
  test.slow(); // three full runs, which can take over 30 seconds in CI
  const chapter = page.getByRole("link", { name: /Scaling and load balancing/ });
  await button(page, "Show a hint").click();
  await balance(page, 4);
  await run(page);
  await expect(message(page)).toContainText("Challenge beaten with 2 stars");
  await expect(message(page)).toContainText("$270 or less");
  await expect(stars(page)).toContainText("2 of 3 stars");

  await addServer(page, 5);
  await run(page);
  await expect(message(page)).toContainText("Challenge beaten with 1 star.");
  await expect(message(page)).toContainText("Your best is still 2 stars");
  await expect(stars(page)).toContainText("2 of 3 stars");

  await page.getByRole("link", { name: "Course map" }).click();
  await expect(chapter).toContainText("2 of 3 stars");
  await page.reload();
  await expect(chapter).toContainText("2 of 3 stars");
  await chapter.click();
  await expect(stars(page)).toContainText("2 of 3 stars");

  await balance(page, 3);
  await run(page);
  await expect(message(page)).toContainText("Challenge beaten with 3 stars");
  await page.getByRole("link", { name: "Course map" }).click();
  await expect(chapter).toContainText("3 of 3 stars");
});

test("a page that missed a better result doesn't overwrite it", async ({ page }) => {
  // A page isn't told about changes to storage that it makes itself, so this one is now out of date.
  await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem("progress")!);
    localStorage.setItem("progress", JSON.stringify({ ...saved, stars: { "scaling-and-load-balancing": 3 } }));
  });
  await balance(page, 4);
  await run(page);

  await expect(message(page)).toContainText("Your best is still 3 stars");
  await page.getByRole("link", { name: "Course map" }).click();
  await expect(page.getByRole("link", { name: /Scaling and load balancing/ })).toContainText("3 of 3 stars");
});
