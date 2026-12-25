import { expect, test, type Page } from "@playwright/test";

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
