import { expect, test, type Page } from "@playwright/test";
import { boxOf, button, carry, clearArea, connect, details, message, panBy, toy } from "./simulator";

const toys = (page: Page) => page.getByRole("group", { name: "Design" }).getByRole("button");
/** The drawing that follows the pointer. */
const lifted = (page: Page) => page.locator(".tray-lifted");

/** The middle of a Component's body, which is where a part is held. */
const middleOf = (page: Page, id: string) =>
  page.evaluate((id) => {
    const corner = document.querySelector<SVGGraphicsElement>(`#toy-${id} > g`)!.getScreenCTM()!;
    return { x: corner.e + 48, y: corner.f + 48 };
  }, id);

/** An empty spot in the clear area, above and between the Components. */
async function emptySpot(page: Page) {
  const box = await boxOf(clearArea(page));
  return { x: box.x + box.width / 2, y: box.y + 70 };
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.clock.install();
  await page.goto("/#/scaling-and-load-balancing/warm-up");
});

test("a server dragged onto a panned mat lands under the pointer and can be connected", async ({ page }) => {
  await panBy(page, -53, 101);
  const spot = await emptySpot(page);

  await carry(page, "Add server", spot);
  const held = await boxOf(lifted(page));
  expect(held.x + held.width / 2).toBeCloseTo(spot.x, 0);
  expect(held.y + held.height / 2).toBeCloseTo(spot.y, 0);
  await expect(toys(page)).toHaveCount(3);
  await page.mouse.up();

  await expect(lifted(page)).toHaveCount(0);
  await expect(toys(page)).toHaveCount(4);
  await expect(toy(page, "Server 2")).toHaveAttribute("aria-pressed", "true");
  await expect(message(page)).toContainText("Added server 2");

  // It moves less than half a cell to snap, and lines up with the others in whole cells.
  const landed = await middleOf(page, "server-2");
  expect(Math.abs(landed.x - spot.x)).toBeLessThanOrEqual(12.5);
  expect(Math.abs(landed.y - spot.y)).toBeLessThanOrEqual(12.5);
  const server = await middleOf(page, "server");
  for (const apart of [landed.x - server.x, landed.y - server.y]) {
    expect(apart / 24).toBeCloseTo(Math.round(apart / 24), 1);
  }

  await connect(page, "Server 2", "Database");
  await expect(message(page)).toContainText("Connected server 2 to the database");
});

test("dropping a part on a panel adds nothing", async ({ page }) => {
  for (const panel of [page.locator(".goal"), page.locator(".controls")]) {
    const box = await boxOf(panel);
    await carry(page, "Add server", { x: box.x + box.width / 2, y: box.y + 20 });
    await expect(lifted(page)).toBeVisible();
    await page.mouse.up();
    await expect(lifted(page)).toHaveCount(0);
    await expect(toys(page)).toHaveCount(3);
  }
  await expect(button(page, "Undo")).toBeDisabled();
});

test("Escape while dragging adds nothing, and keeps the selection", async ({ page }) => {
  await toy(page, "Server").click();
  const spot = await emptySpot(page);
  await carry(page, "Add server", spot);
  await page.keyboard.press("Escape");
  await expect(lifted(page)).toHaveCount(0);

  // The button is still down, so it takes more than letting go of the part to be safe.
  await page.mouse.move(spot.x + 30, spot.y);
  await expect(lifted(page)).toHaveCount(0);
  await page.mouse.up();
  await expect(toys(page)).toHaveCount(3);
  await expect(button(page, "Undo")).toBeDisabled();
  await expect(details(page)).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(details(page)).toHaveCount(0);
});

test("a part dropped too close to a component is refused with a reason", async ({ page }) => {
  const server = await middleOf(page, "server");
  await carry(page, "Add load balancer", { x: server.x + 60, y: server.y + 20 });
  await page.mouse.up();

  await expect(message(page)).toContainText("Leave some space between components.");
  await expect(lifted(page)).toHaveCount(0);
  await expect(toys(page)).toHaveCount(3);
  await expect(button(page, "Undo")).toBeDisabled();
});

test("one undo removes a part that was dragged in", async ({ page }) => {
  await carry(page, "Add server", await emptySpot(page));
  await page.mouse.up();
  await expect(toys(page)).toHaveCount(4);

  await button(page, "Undo").click();
  await expect(toys(page)).toHaveCount(3);
  await expect(button(page, "Undo")).toBeDisabled();
});

test("a click, Enter and Space still add a part, even after a drag", async ({ page }) => {
  await carry(page, "Add server", await emptySpot(page));
  await page.keyboard.press("Escape");
  await page.mouse.up();

  await button(page, "Add server").focus();
  await page.keyboard.press("Enter");
  await expect(toys(page)).toHaveCount(4);
  await page.keyboard.press("Space");
  await expect(toys(page)).toHaveCount(5);
  await button(page, "Add server").click();
  await expect(toys(page)).toHaveCount(6);
});

test("Enter during a drag doesn't add a second part", async ({ page }) => {
  await carry(page, "Add server", await emptySpot(page));
  await button(page, "Add server").focus();
  await page.keyboard.press("Enter");
  await expect(toys(page)).toHaveCount(3);
  await page.mouse.up();
  await expect(toys(page)).toHaveCount(4);
});

test("a part is let go when the release was never heard, as when a menu opens", async ({ page }) => {
  await carry(page, "Add server", await emptySpot(page));
  await expect(lifted(page)).toBeVisible();
  // A move with nothing held down is the first sign of it.
  await button(page, "Add server").dispatchEvent("pointermove", { isPrimary: true, buttons: 0, clientX: 700, clientY: 300 });
  await expect(lifted(page)).toHaveCount(0);
  await page.mouse.up();
  await expect(toys(page)).toHaveCount(3);
});
