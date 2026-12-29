import { expect, test, type Locator, type Page } from "@playwright/test";
import { boxOf, button, choose, connect, details, drag, message, panBy, toy } from "./simulator";

const cost = (page: Page) => page.getByRole("group", { name: "Total cost" });

/** How far one Component is from another. Unlike a place on screen, it holds while the whole mat slides. */
const offset = (page: Page, from: string, to: string) =>
  page.evaluate(
    (ids) => {
      const [a, b] = ids.map((id) => document.querySelector(`#toy-${id} > g`)!.getBoundingClientRect());
      return { x: b!.x - a!.x, y: b!.y - a!.y };
    },
    [from, to],
  );

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await page.goto("/#/scaling-and-load-balancing/warm-up");
});

test("two servers behind a load balancer cope with the traffic", async ({ page }) => {
  await button(page, "Add load balancer").click();
  await button(page, "Add server").click();
  await expect(cost(page)).toContainText("$220");

  await toy(page, "Clients").click();
  await button(page, "Disconnect the clients from the server").click();
  await expect(message(page)).toContainText("Connect the clients");
  await expect(button(page, "Run traffic")).toBeDisabled();

  await connect(page, "Clients", "Load balancer");
  await connect(page, "Load balancer", "Server");
  await connect(page, "Load balancer", "Server 2");
  await expect(message(page)).toContainText("Connect server 2 to a database");
  await connect(page, "Server 2", "Database");

  await button(page, "Run traffic").click();
  await page.clock.runFor(20_000);
  await expect(message(page)).toContainText("No requests were dropped");
  await expect(toy(page, "Server")).toHaveAccessibleName("Server: Busy");
  await expect(toy(page, "Server 2")).toHaveAccessibleName("Server 2: Busy");
});

test("a design can be built and run with only the keyboard", async ({ page }) => {
  const press = (...keys: string[]) => keys.reduce((done, key) => done.then(() => page.keyboard.press(key)), Promise.resolve());
  const tabTo = async (target: Locator) => {
    for (let i = 0; i < 40; i++) {
      if (await target.evaluate((element) => element === document.activeElement)) return;
      await press("Tab");
    }
    throw new Error("Tab never reached it");
  };
  const connectWithKeys = async (from: string, to: string) => {
    await tabTo(toy(page, from));
    await press("c");
    await tabTo(toy(page, to));
    await press("Enter");
  };

  await tabTo(button(page, "Add load balancer"));
  await press("Enter");
  await tabTo(button(page, "Add server"));
  await press("Space");
  await tabTo(toy(page, "Clients"));
  await press("Enter");
  await tabTo(button(page, "Disconnect the clients from the server"));
  await press("Enter");

  await connectWithKeys("Clients", "Load balancer");
  await connectWithKeys("Load balancer", "Server");
  await connectWithKeys("Load balancer", "Server 2");
  await connectWithKeys("Server 2", "Database");

  const apart = async () => (await offset(page, "server", "server-2")).x;
  const before = await apart();
  await press("Shift+Tab");
  await tabTo(toy(page, "Server 2"));
  await press("ArrowLeft");
  await expect.poll(apart).toBeLessThan(before);

  await tabTo(button(page, "Run traffic"));
  await press("Enter");
  await page.clock.runFor(20_000);
  await expect(message(page)).toContainText("No requests were dropped");
});

test("a connection that isn't allowed is refused with a reason", async ({ page }) => {
  await connect(page, "Clients", "Database");

  await expect(message(page)).toContainText("Put a server between them");
  await expect(details(page).getByRole("listitem")).toHaveCount(1);
});

test("changing the design ends the run, and moving a component doesn't", async ({ page }) => {
  await button(page, "Run traffic").click();
  await page.clock.runFor(2_000);
  const before = await offset(page, "clients", "server");

  await drag(page, toy(page, "Server"), 0, 96);
  expect((await offset(page, "clients", "server")).y).toBeCloseTo(before.y + 96, 0);
  await expect(button(page, "Pause")).toBeVisible();

  await button(page, "Add server").click();
  await expect(button(page, "Run traffic")).toBeVisible();
});

test("a component dropped on another goes back", async ({ page }) => {
  const server = (await toy(page, "Server").boundingBox())!;
  const database = (await toy(page, "Database").boundingBox())!;
  const before = await offset(page, "clients", "server");

  await drag(page, toy(page, "Server"), database.x - server.x, 0);

  await expect(message(page)).toContainText("Leave some space");
  expect((await offset(page, "clients", "server")).x).toBeCloseTo(before.x, 0);
});

test("the details show a component's figures and its load during a run", async ({ page }) => {
  await toy(page, "Server").click();
  await expect(details(page)).toContainText("500 per second");
  await expect(details(page)).toContainText("40 ms");
  await expect(details(page)).toContainText("$50");

  await button(page, "Run traffic").click();
  await page.clock.runFor(10_000);
  await expect(details(page)).toContainText("160% of capacity");
});

test("changes can be undone one at a time", async ({ page }) => {
  await expect(button(page, "Undo")).toBeDisabled();
  await toy(page, "Server").click();
  await page.keyboard.press("Delete");
  await expect(toy(page, "Server")).toHaveCount(0);
  await expect(cost(page)).toContainText("$90");
  await button(page, "Add load balancer").click();

  await button(page, "Undo").click();
  await expect(toy(page, "Load balancer")).toHaveCount(0);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(toy(page, "Server")).toBeVisible();
  await expect(cost(page)).toContainText("$140");
  await expect(button(page, "Run traffic")).toBeEnabled();
  await expect(button(page, "Undo")).toBeDisabled();
});

test("a refusal during a run is shown, then makes way for the result", async ({ page }) => {
  await button(page, "Run traffic").click();
  await page.clock.runFor(2_000);
  const server = (await toy(page, "Server").boundingBox())!;
  const database = (await toy(page, "Database").boundingBox())!;

  await drag(page, toy(page, "Server"), database.x - server.x, 0);
  await expect(message(page)).toContainText("Leave some space");

  await page.clock.runFor(20_000);
  await expect(message(page)).toContainText("requests were dropped");
});

test("undo keeps working after it removes the component that had focus", async ({ page }) => {
  await button(page, "Add load balancer").click();
  await button(page, "Add server").click();
  await toy(page, "Server 2").focus();

  await page.keyboard.press("ControlOrMeta+z");
  await expect(toy(page, "Server 2")).toHaveCount(0);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(toy(page, "Load balancer")).toHaveCount(0);
});

test("a component removed while it is dragged leaves nothing behind", async ({ page }) => {
  await button(page, "Add server").click();
  const placed = (await toy(page, "Server 2").boundingBox())!;

  await page.mouse.move(placed.x + 60, placed.y + 60);
  await page.mouse.down();
  await page.mouse.move(placed.x - 180, placed.y + 60, { steps: 5 });
  await page.keyboard.press("ControlOrMeta+z");
  await page.mouse.up();
  await expect(toy(page, "Server 2")).toHaveCount(0);

  await button(page, "Add server").click();
  expect((await toy(page, "Server 2").boundingBox())!.x).toBeCloseTo(placed.x, 0);
});

test("components stay put while one is being connected", async ({ page }) => {
  const before = (await toy(page, "Clients").boundingBox())!;
  await toy(page, "Clients").focus();
  await page.keyboard.press("c");
  await page.keyboard.press("ArrowDown");
  await drag(page, toy(page, "Server"), 0, 96);

  expect((await toy(page, "Clients").boundingBox())!.y).toBeCloseTo(before.y, 0);
  await expect(message(page)).toContainText("Choose a component for the clients");
  await choose(page, "Database");
  await expect(message(page)).toContainText("Put a server between them");
});

test("components can use the whole mat on a large screen, and stay reachable on a smaller one", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1300 });
  const database = toy(page, "Database");
  const before = await boxOf(database);

  await drag(page, database, 120, 336);
  const moved = await boxOf(database);
  expect(moved.x).toBeCloseTo(before.x + 120, 0);
  expect(moved.y).toBeCloseTo(before.y + 336, 0);

  await page.setViewportSize({ width: 1280, height: 800 });
  await panBy(page, -120, -200);
  await database.click();
  await expect(details(page)).toContainText("Database");
});

test("a design is still there after leaving its step or reloading, and can be undone", async ({ page }) => {
  await button(page, "Add server").click();
  await button(page, "Continue to the reading and video").click();
  await page.getByRole("navigation", { name: "Steps" }).getByRole("link", { name: "Warm-up" }).click();
  await expect(toy(page, "Server 2")).toBeVisible();

  await page.reload();
  await expect(toy(page, "Server 2")).toBeVisible();
  await button(page, "Undo").click();
  await expect(toy(page, "Server 2")).toHaveCount(0);
  await expect(button(page, "Undo")).toBeDisabled();
});

test("a kept design doesn't change another step", async ({ page }) => {
  await button(page, "Add server").click();
  await button(page, "Continue to the reading and video").click();
  await button(page, "Continue to the challenge").click();
  await expect(toy(page, "Server")).toBeVisible();
  await expect(toy(page, "Server 2")).toHaveCount(0);
});

test("a component goes back when the release was never heard, as when a menu opens", async ({ page }) => {
  const before = (await toy(page, "Server").boundingBox())!;
  await page.mouse.move(before.x + 60, before.y + 60);
  await page.mouse.down();
  await page.mouse.move(before.x - 60, before.y + 60, { steps: 5 });
  // A move with nothing held down is the first sign of it.
  await toy(page, "Server").dispatchEvent("pointermove", { isPrimary: true, buttons: 0, clientX: before.x - 120, clientY: before.y + 60 });
  await page.mouse.up();
  expect((await toy(page, "Server").boundingBox())!.x).toBeCloseTo(before.x, 0);
});
