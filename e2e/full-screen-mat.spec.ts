import { expect, test, type Locator, type Page } from "@playwright/test";
import { boxOf, button, clearArea, details, mat, message, toy } from "./simulator";

const goal = (page: Page) => page.getByRole("region", { name: "Goal" });

async function openWarmUp(page: Page) {
  await page.goto("/#/scaling-and-load-balancing/warm-up");
}

async function openChallenge(page: Page) {
  await openWarmUp(page);
  await button(page, "Continue to the reading and video").click();
  await button(page, "Continue to the challenge").click();
}

/** Fails if the page can scroll, or if a control is off the screen or covered. Panels may scroll inside. */
async function expectAllReachable(page: Page) {
  const problems = await page.evaluate(() => {
    const root = document.documentElement;
    const found: string[] = [];
    if (root.scrollHeight > innerHeight || root.scrollWidth > innerWidth) found.push("the page scrolls");
    for (const control of document.querySelectorAll("a, button, .screen-play [role=status]")) {
      if (!control.checkVisibility()) continue;
      control.scrollIntoView({ block: "nearest" });
      const { x, y, width, height } = control.getBoundingClientRect();
      const hit = document.elementFromPoint(x + width / 2, y + height / 2);
      if (!hit || !control.contains(hit)) found.push(`can't reach "${control.textContent}"`);
    }
    if (scrollY !== 0 || scrollX !== 0) found.push("the page scrolled");
    return found;
  });
  expect(problems).toEqual([]);
}

const right = ({ x, width }: { x: number; width: number }) => x + width;
const bottom = ({ y, height }: { y: number; height: number }) => y + height;

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
]) {
  test.describe(`at ${viewport.width} by ${viewport.height}`, () => {
    test.use({ viewport });

    for (const [step, open] of [
      ["warm-up", openWarmUp],
      ["challenge", openChallenge],
    ] as const) {
      test(`the ${step} fills the window, and every control is in reach`, async ({ page }) => {
        await open(page);
        expect(await boxOf(mat(page))).toEqual({ x: 0, y: 0, ...viewport });
        await expectAllReachable(page);

        await toy(page, "Server").click();
        await expect(details(page)).toBeVisible();
        await expectAllReachable(page);

        // The goal the other way round, folded or open.
        await button(page, "Goal details").click();
        await expectAllReachable(page);
      });
    }

    test("the panels sit around the clear area", async ({ page }) => {
      await openChallenge(page);
      await toy(page, "Server").click();
      const clear = await boxOf(clearArea(page));
      const panel = (inside: Locator) => boxOf(page.locator(".panel").filter({ has: inside }));

      const steps = await panel(page.getByRole("navigation", { name: "Steps" }));
      const numbers = await panel(page.getByRole("group", { name: "Total cost" }));
      const controls = await panel(button(page, "Run traffic"));
      expect(bottom(steps)).toBeLessThanOrEqual(clear.y);
      expect(bottom(numbers)).toBeLessThanOrEqual(clear.y);
      expect(right(steps)).toBeLessThan(numbers.x);
      expect(right(await boxOf(goal(page)))).toBeLessThanOrEqual(clear.x);
      expect((await boxOf(details(page))).x).toBeGreaterThanOrEqual(right(clear));
      expect(controls.y).toBeGreaterThanOrEqual(bottom(clear));
      expect(bottom(await boxOf(message(page)))).toBeLessThanOrEqual((await boxOf(button(page, "Run traffic"))).y);
      // Room for a whole Component.
      expect(clear.width).toBeGreaterThan(160);
      expect(clear.height).toBeGreaterThan(200);
    });
  });
}

test("the goal panel holds the whole goal in the challenge, and only the title and note in the warm-up", async ({ page }) => {
  await openWarmUp(page);
  await expect(goal(page).getByRole("heading", { level: 1 })).toHaveText("One server, rising traffic");
  await expect(goal(page)).toContainText("meant to fail");
  await expect(goal(page).getByRole("group")).toHaveCount(0);

  await openChallenge(page);
  await expect(goal(page).getByRole("heading", { level: 1 })).toHaveText("The lunchtime rush");
  for (const name of ["Expected traffic", "Targets", "Budget", "Stars"]) {
    await expect(goal(page).getByRole("group", { name })).toBeVisible();
  }
  await expect(goal(page).getByRole("button", { name: "Show a hint" })).toBeVisible();
});

test("panels scroll inside themselves in a short window and with extra large text", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 500 });
  await openChallenge(page);
  await toy(page, "Server").click();
  await expectAllReachable(page);

  await page.setViewportSize({ width: 1024, height: 768 });
  await page.evaluate(() => (document.documentElement.dataset.textSize = "x-large"));
  await expectAllReachable(page);
  expect((await boxOf(clearArea(page))).height).toBeGreaterThan(200);
});

test("below 1024 pixels the simulator asks for a wider screen, and keeps the design", async ({ page }) => {
  const request = page.getByText("needs a wider screen");
  await page.setViewportSize({ width: 1024, height: 768 });
  await openWarmUp(page);
  await expect(request).toBeHidden();
  await button(page, "Add server").click();

  await page.setViewportSize({ width: 1023, height: 768 });
  await expect(request).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(button(page, "Run traffic")).toBeHidden();
  await expect(mat(page)).toBeHidden();
  await expect(button(page, "Continue to the reading and video")).toBeVisible();

  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(toy(page, "Server 2")).toBeVisible();
});

test("a simulator first opened in a narrow window is centred once there is room", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 768 });
  await openWarmUp(page);
  await expect(page.getByText("needs a wider screen")).toBeVisible();

  await page.setViewportSize({ width: 1440, height: 900 });
  await expect
    .poll(async () => {
      const clear = await boxOf(clearArea(page));
      const [first, last] = [await boxOf(toy(page, "Clients")), await boxOf(toy(page, "Database"))];
      return Math.round(first.x - clear.x - (right(clear) - right(last)));
    })
    .toBe(0);
});

test("resizing the window forgets a component that was removed", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openWarmUp(page);
  // Down to the bottom of the clear area, where a shorter window would hide it.
  await toy(page, "Database").focus();
  for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Delete");
  await expect(details(page)).toHaveCount(0);
  await page.waitForTimeout(300); // longer than a slide
  const before = await boxOf(toy(page, "Server"));

  // What is in the middle stays there, so everything moves by half.
  await page.setViewportSize({ width: 1440, height: 700 });
  await page.waitForTimeout(300);
  expect((await boxOf(toy(page, "Server"))).y).toBeCloseTo(before.y - 100, 0);
});

test("quick edits while the details open don't shift the mat later", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openWarmUp(page);
  await toy(page, "Server").focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowLeft");
  await expect(details(page)).toBeVisible();
  await page.waitForTimeout(300); // longer than a slide
  const before = await boxOf(toy(page, "Clients"));

  await page.setViewportSize({ width: 1440, height: 860 });
  await page.waitForTimeout(300);
  expect((await boxOf(toy(page, "Clients"))).x).toBeCloseTo(before.x, 0);
});
