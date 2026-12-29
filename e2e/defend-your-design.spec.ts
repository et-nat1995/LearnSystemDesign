import { expect, test, type Page } from "@playwright/test";
import { balance, button, nextOffer, openChallenge, removeServer, run } from "./simulator";

const design = (page: Page) => page.getByRole("img", { name: /^Your design/ });
const field = (page: Page) => page.getByRole("textbox", { name: "Your defence" });
const modelAnswer = (page: Page) => page.getByRole("region", { name: "Model answer" });
const checklist = (page: Page) => page.getByRole("group", { name: "Checklist" });

async function beatTheChallenge(page: Page) {
  await page.clock.install();
  await openChallenge(page);
  await balance(page, 4);
  await run(page);
  await nextOffer(page).click();
}

test("a defence is written beside the design, then marked against the model answer, and kept", async ({ page }) => {
  await beatTheChallenge(page);
  await expect(design(page)).toBeVisible();
  await expect(design(page)).toHaveAccessibleName(/1 load balancer, 4 servers and 1 database/);
  await expect(page.getByText("$320")).toBeVisible();
  await expect(modelAnswer(page)).toHaveCount(0);
  await expect(checklist(page)).toHaveCount(0);

  // Nothing to submit yet.
  await expect(button(page, "Submit defence")).toBeDisabled();
  await field(page).fill("Four servers leave headroom.");
  await button(page, "Submit defence").click();

  await expect(modelAnswer(page)).toBeVisible();
  await expect(modelAnswer(page).getByRole("heading").first()).toBeFocused();
  await expect(design(page)).toBeVisible();
  const first = checklist(page).getByRole("checkbox").first();
  await expect(first).not.toBeChecked();
  await first.check();

  await page.reload();
  await expect(field(page)).toHaveValue("Four servers leave headroom.");
  await expect(first).toBeChecked();
  await expect(checklist(page).getByRole("checkbox", { checked: true })).toHaveCount(1);
  await expect(modelAnswer(page)).toBeVisible();

  await field(page).fill("Four servers leave headroom, for $50 more.");
  await page.reload();
  await expect(field(page)).toHaveValue("Four servers leave headroom, for $50 more.");
  await expect(first).toBeChecked();

  await button(page, "Finish the chapter").click();
  const chapter = page.getByRole("link", { name: /Scaling and load balancing/ });
  await expect(chapter).toContainText("4 of 4 steps finished");
  await expect(chapter).toContainText("2 of 3 stars");
});

test("an unfinished defence is kept, with the model answer still hidden", async ({ page }) => {
  await beatTheChallenge(page);
  await field(page).fill("A first thought");
  await page.getByRole("navigation", { name: "Steps" }).getByRole("link", { name: "Reading and video" }).click();
  await page.getByRole("navigation", { name: "Steps" }).getByRole("link", { name: "Defence" }).click();

  await expect(field(page)).toHaveValue("A first thought");
  await expect(modelAnswer(page)).toHaveCount(0);
});

test("without a winning design, the defence leads back to the challenge", async ({ page }) => {
  await openChallenge(page);
  await button(page, "Continue to the defence").click();

  await expect(field(page)).toHaveCount(0);
  await page.getByRole("link", { name: "Go to the challenge" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("The lunchtime rush");
});

test("a challenge beaten before designs were saved can be beaten again to defend it", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem(
      "progress",
      '{"version":2,"finished":{"scaling-and-load-balancing":["warm-up","reading","challenge"]},"stars":{"scaling-and-load-balancing":3}}',
    ),
  );
  await page.reload();
  await page.getByRole("link", { name: /Scaling and load balancing/ }).click();
  await page.getByRole("link", { name: "Go to the challenge" }).click();
  await balance(page, 4);
  await run(page);
  await nextOffer(page).click();
  await expect(design(page)).toHaveAccessibleName(/4 servers/);

  // Worth no more than the saved stars, but better than the saved design.
  await page.getByRole("navigation", { name: "Steps" }).getByRole("link", { name: "Challenge" }).click();
  await removeServer(page, 4);
  await run(page);
  await nextOffer(page).click();
  await expect(design(page)).toHaveAccessibleName(/3 servers/);
  await page.getByRole("link", { name: "Course map" }).click();
  await expect(page.getByRole("link", { name: /Scaling and load balancing/ })).toContainText("3 of 3 stars");
});

for (const [screen, width] of [
  ["a phone", 360],
  ["a small laptop", 1024],
] as const) {
  test(`the defence fits ${screen} without scrolling sideways`, async ({ page }) => {
    await beatTheChallenge(page);
    await field(page).fill("Four servers.");
    await button(page, "Submit defence").click();
    await page.setViewportSize({ width, height: 800 });

    await expect(design(page)).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test("a defence that can't be saved says so, until it can", async ({ page }) => {
  await beatTheChallenge(page);
  await page.evaluate(() => {
    const { setItem } = Storage.prototype;
    Storage.prototype.setItem = () => {
      throw new Error("full");
    };
    Object.assign(window, { makeRoom: () => (Storage.prototype.setItem = setItem) });
  });
  await field(page).fill("A long answer");
  await expect(page.getByRole("alert")).toContainText("can't be saved");
  await expect(page.getByText("Saved as you type")).toHaveCount(0);

  await page.evaluate(() => (window as unknown as { makeRoom: () => void }).makeRoom());
  await field(page).fill("A longer answer");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.reload();
  await expect(field(page)).toHaveValue("A longer answer");
});
