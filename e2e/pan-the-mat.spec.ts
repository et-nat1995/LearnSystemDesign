import { expect, test, type Page } from "@playwright/test";
import { boxOf, button, clearArea, details, drag, message, panBy, toy } from "./simulator";

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await page.goto("/#/scaling-and-load-balancing/warm-up");
});

/** Whether all of a Component is in the part of the mat that no panel covers. */
async function isInView(page: Page, name: string) {
  const [inner, outer] = [await boxOf(toy(page, name)), await boxOf(clearArea(page))];
  return (
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.width <= outer.x + outer.width &&
    inner.y + inner.height <= outer.y + outer.height
  );
}

test("the design starts in the middle of the clear area", async ({ page }) => {
  const outer = await boxOf(clearArea(page));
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
  await expect.poll(() => isInView(page, "Server 2")).toBe(true);
});

test("a component that is out of view slides into view when it is focused or selected", async ({ page }) => {
  for (let i = 0; i < 4; i++) await panBy(page, 380, 0);
  expect(await isInView(page, "Server")).toBe(false);

  await toy(page, "Clients").focus();
  await page.keyboard.press("Tab");
  await expect(toy(page, "Server")).toBeFocused();
  await expect.poll(() => isInView(page, "Server")).toBe(true);
  await panBy(page, 300, 0);
  await panBy(page, 300, 0);
  // It still has focus, so this is only about selecting it.
  await toy(page, "Server").evaluate((element: SVGElement) => element.focus());
  await page.keyboard.press("c");
  await expect.poll(() => isInView(page, "Server")).toBe(true);
  await page.keyboard.press("Escape");

  // Leaves only part of it in view, then presses that part.
  const outer = await boxOf(clearArea(page));
  const server = await boxOf(toy(page, "Server"));
  await panBy(page, outer.x + outer.width - server.x - 60, 0);
  expect(await isInView(page, "Server")).toBe(false);
  await page.mouse.click(outer.x + outer.width - 25, server.y + 40);
  await expect(toy(page, "Server")).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => isInView(page, "Server")).toBe(true);
});

test("with reduced motion the mat jumps to a component", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (let i = 0; i < 4; i++) await panBy(page, 380, 0);
  await toy(page, "Database").focus();
  expect(await isInView(page, "Database")).toBe(true);
});

test("a component added when there is no room in view is slid to", async ({ page }) => {
  for (const name of ["Server 2", "Server 3", "Server 4", "Server 5", "Server 6", "Server 7"]) {
    await button(page, "Add server").click();
    await expect.poll(() => isInView(page, name)).toBe(true);
  }
  // Eight fit in view, and this is the ninth, so the mat had to move.
  const all = ["Clients", "Database", "Server", "Server 2", "Server 3", "Server 4", "Server 5", "Server 6"];
  const inView = await Promise.all(all.map((name) => isInView(page, name)));
  expect(inView).toContain(false);
});

test("a component dropped over the edge slides back into view", async ({ page }) => {
  await drag(page, toy(page, "Database"), 200, 0);
  await expect.poll(() => isInView(page, "Database")).toBe(true);
});

test("an empty click or Escape clears the selection, after cancelling a connection", async ({ page }) => {
  const clickEmptySpot = () => panBy(page, 0, 0);

  await toy(page, "Server").click();
  await button(page, "Connect to…").click();
  await clickEmptySpot();
  await expect(button(page, "Connect to…")).toBeVisible();
  await clickEmptySpot();
  await expect(details(page)).toHaveCount(0);

  await toy(page, "Server").click();
  await button(page, "Connect to…").click();
  await page.keyboard.press("Escape");
  await expect(button(page, "Connect to…")).toBeVisible();
  await button(page, "Connect to…").focus();
  await page.keyboard.press("Escape");
  await expect(details(page)).toHaveCount(0);
  await expect(toy(page, "Server")).toBeFocused();
});

test("panning keeps the selection", async ({ page }) => {
  await toy(page, "Server").click();
  await panBy(page, 40, 0);
  await expect(toy(page, "Server")).toHaveAttribute("aria-pressed", "true");
});

test("Escape works after clicking text that can't take focus", async ({ page }) => {
  await toy(page, "Server").click();
  await details(page).getByText("500 per second").click();
  await page.keyboard.press("Escape");
  await expect(details(page)).toHaveCount(0);
  await expect(toy(page, "Server")).toBeFocused();
});

test("a selected component slides out from under its details, and nothing moves when they close", async ({ page }) => {
  // Measured on another Component, because a focus ring makes the box larger.
  const server = toy(page, "Server");
  const before = await boxOf(server);
  await toy(page, "Database").click();
  await expect.poll(() => isInView(page, "Database")).toBe(true);
  await page.waitForTimeout(300); // longer than a slide
  const slid = await boxOf(server);
  expect(slid.x).toBeLessThan(before.x);

  await page.keyboard.press("Escape");
  await expect(details(page)).toHaveCount(0);
  await page.waitForTimeout(300); // longer than a slide
  expect((await boxOf(server)).x).toBeCloseTo(slid.x, 0);
});

test("opening details doesn't move a component that they leave clear", async ({ page }) => {
  const clients = toy(page, "Clients");
  const before = await boxOf(clients);
  await clients.click();
  await expect(details(page)).toBeVisible();
  await page.waitForTimeout(300); // longer than a slide
  expect((await boxOf(clients)).x).toBeCloseTo(before.x, 0);
});

test("the mat stops following the pointer when the release was never heard", async ({ page }) => {
  const area = await boxOf(clearArea(page));
  const start = { x: area.x + 20, y: area.y + area.height - 20 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 60, start.y, { steps: 5 });
  const panned = await boxOf(toy(page, "Server"));
  for (const x of [100, 140]) {
    await page.locator(".mat").dispatchEvent("pointermove", { isPrimary: true, buttons: 0, clientX: start.x + x, clientY: start.y });
  }
  expect((await boxOf(toy(page, "Server"))).x).toBeCloseTo(panned.x, 0);
  await page.mouse.up();
});
