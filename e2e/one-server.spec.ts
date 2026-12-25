import { expect, test, type Page } from "@playwright/test";
import { boxOf, clearArea, nextOffer } from "./simulator";

const button = (page: Page, name: string) => page.getByRole("button", { name });
const mat = (page: Page) => page.getByRole("group", { name: "Design" });
const toy = (page: Page, name: RegExp) => mat(page).getByRole("button", { name });
const readout = (page: Page, name: string) => page.getByRole("group", { name });

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await page.goto("/#/scaling-and-load-balancing/warm-up");
});

test("the server fails once traffic passes its capacity", async ({ page }) => {
  await expect(readout(page, "Total cost")).toContainText("$140");

  await button(page, "Run traffic").click();
  await page.clock.runFor(1_000);
  await expect(toy(page, /Server: Calm/)).toBeVisible();
  await expect(readout(page, "Errors")).toContainText("0%");
  await expect(page.getByTestId("bead").first()).toBeVisible();

  await page.clock.runFor(9_000);
  await expect(toy(page, /Server: Dropping requests/)).toBeVisible();
  await expect(toy(page, /Database: Calm/)).toBeVisible();
  await expect(mat(page).getByText("Dropping requests")).toBeVisible();
  await expect(readout(page, "Response time")).toContainText("2,050 ms");
  await expect(readout(page, "Errors")).toContainText("38%");
  await expect(page.getByRole("status")).toContainText("requests are being dropped");

  await page.clock.runFor(10_000);
  await expect(page.getByRole("status")).toContainText(/[\d,]+ requests were dropped/);
  await expect(button(page, "Run again")).toBeVisible();
});

test("a finished warm-up offers the next step, which is reachable by keyboard and doesn't take focus", async ({ page }) => {
  const clearBefore = await boxOf(clearArea(page));
  await button(page, "Run traffic").click();
  await page.clock.runFor(25_000);
  await expect(button(page, "Run again")).toBeFocused();
  expect(await boxOf(clearArea(page))).toEqual(clearBefore);

  const next = nextOffer(page);
  await expect(next).toHaveText("Continue to the reading and video");
  for (let i = 0; i < 20 && !(await next.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press("Shift+Tab");
  }
  await expect(next).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Reading and video");
});

test("the next step's offer goes away on a design change", async ({ page }) => {
  await button(page, "Run traffic").click();
  await page.clock.runFor(25_000);
  await expect(nextOffer(page)).toBeVisible();

  await button(page, "Add server").click();
  await expect(nextOffer(page)).toBeHidden();
});

test("the next step's offer goes away when a new run begins", async ({ page }) => {
  await button(page, "Run traffic").click();
  await page.clock.runFor(25_000);
  await expect(nextOffer(page)).toBeVisible();

  await button(page, "Run again").click();
  await expect(nextOffer(page)).toBeHidden();
});

test("the next step's offer goes away on reset", async ({ page }) => {
  await button(page, "Run traffic").click();
  await page.clock.runFor(25_000);
  await expect(nextOffer(page)).toBeVisible();

  await button(page, "Reset").click();
  await expect(nextOffer(page)).toBeHidden();
});

test("requests reach the server before any travel on to the database", async ({ page }) => {
  const server = await mat(page).getByText("Server").boundingBox();
  const furthestBead = async () => {
    const boxes = await page.getByTestId("bead").evaluateAll((beads) => beads.map((b) => b.getBoundingClientRect().x));
    return Math.max(...boxes);
  };

  await button(page, "Run traffic").click();
  await page.clock.runFor(1_000);
  expect(await furthestBead()).toBeLessThan(server!.x);

  await page.clock.runFor(2_000);
  expect(await furthestBead()).toBeGreaterThan(server!.x);
});

test("a run can be paused, resumed and reset", async ({ page }) => {
  const traffic = readout(page, "Traffic");

  await button(page, "Run traffic").click();
  await page.clock.runFor(2_000);
  await button(page, "Pause").click();
  const paused = await traffic.textContent();
  await page.clock.runFor(3_000);
  await expect(traffic).toHaveText(paused!);

  await button(page, "Resume").click();
  await page.clock.runFor(2_000);
  await expect(traffic).not.toHaveText(paused!);

  await button(page, "Reset").click();
  await expect(button(page, "Run traffic")).toBeVisible();
  await expect(readout(page, "Errors")).not.toContainText("%");
  await expect(page.getByTestId("bead")).toHaveCount(0);
});

test("reduced motion replaces moving beads with request counts", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await button(page, "Run traffic").click();
  await page.clock.runFor(8_000);

  await expect(page.getByTestId("bead").first()).toBeHidden();
  await expect(mat(page).getByText("800 per second")).toBeVisible();
});
