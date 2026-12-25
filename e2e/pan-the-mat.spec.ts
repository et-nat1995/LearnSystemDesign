import { expect, test, type Page } from "@playwright/test";
import { boxOf, button, drag, mat, message, panBy, toy } from "./simulator";

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await page.goto("/#/scaling-and-load-balancing/warm-up");
});

/** Whether all of a Component is inside the mat. */
async function isInView(page: Page, name: string) {
  const [inner, outer] = [await boxOf(toy(page, name)), await boxOf(mat(page))];
  return (
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.width <= outer.x + outer.width &&
    inner.y + inner.height <= outer.y + outer.height
  );
}

test("the design starts in the middle of the mat", async ({ page }) => {
  const outer = await boxOf(mat(page));
  const [first, last] = [await boxOf(toy(page, "Clients")), await boxOf(toy(page, "Database"))];
  expect(first.x - outer.x).toBeCloseTo(outer.x + outer.width - (last.x + last.width), 0);
  expect(first.y - outer.y).toBeCloseTo(outer.y + outer.height - (first.y + first.height), 0);
});

test("dragging an empty spot pans the mat, and leaves the design and its run alone", async ({ page }) => {
  await button(page, "Run traffic").click();
  await page.clock.runFor(2_000);
  const before = [await boxOf(toy(page, "Clients")), await boxOf(toy(page, "Server"))];

  await panBy(page, -130, 50);

  const after = [await boxOf(toy(page, "Clients")), await boxOf(toy(page, "Server"))];
  after.forEach((box, i) => {
    expect(box.x).toBeCloseTo(before[i]!.x - 130, 0);
    expect(box.y).toBeCloseTo(before[i]!.y + 50, 0);
  });
  await expect(button(page, "Pause")).toBeVisible();
  await expect(button(page, "Undo")).toBeDisabled();

  await page.clock.runFor(20_000);
  await expect(message(page)).toContainText("requests were dropped");
  await panBy(page, 60, 0);
  await expect(message(page)).toContainText("requests were dropped");
});

test("panning stops while a component is still in view", async ({ page }) => {
  for (let i = 0; i < 4; i++) await panBy(page, 380, 0);
  expect(await isInView(page, "Clients")).toBe(true);
  expect(await isInView(page, "Server")).toBe(false);

  for (let i = 0; i < 6; i++) await panBy(page, -380, 0);
  expect(await isInView(page, "Database")).toBe(true);
  expect(await isInView(page, "Server")).toBe(false);
});

test("a component can be moved by pointer and keyboard after panning", async ({ page }) => {
  await panBy(page, -130, 50);
  const before = await boxOf(toy(page, "Server"));

  await drag(page, toy(page, "Server"), -48, 24);
  const dragged = await boxOf(toy(page, "Server"));
  expect(dragged.x).toBeCloseTo(before.x - 48, 0);
  expect(dragged.y).toBeCloseTo(before.y + 24, 0);

  // The first press also shows the focus ring, which makes the box larger.
  await page.keyboard.press("ArrowRight");
  const stepped = await boxOf(toy(page, "Server"));
  await page.keyboard.press("ArrowRight");
  expect((await boxOf(toy(page, "Server"))).x).toBeCloseTo(stepped.x + 24, 0);
});

test("an added component lands in view after panning", async ({ page }) => {
  for (let i = 0; i < 4; i++) await panBy(page, 380, 0);
  await button(page, "Add server").click();
  expect(await isInView(page, "Server 2")).toBe(true);
  expect(await isInView(page, "Clients")).toBe(true);
});
