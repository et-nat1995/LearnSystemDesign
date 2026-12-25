import { expect, test, type Locator, type Page } from "@playwright/test";

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });
const toy = (page: Page, name: string) =>
  page.getByRole("group", { name: "Design" }).getByRole("button", { name: new RegExp(`^${name}(:|$)`) });
const inspector = (page: Page) => page.getByRole("region", { name: "Details" });
const message = (page: Page) => page.getByRole("status");
const cost = (page: Page) => page.getByRole("group", { name: "Total cost" });

async function connect(page: Page, from: string, to: string) {
  await toy(page, from).click();
  await button(page, "Connect to…").click();
  await toy(page, to).click();
}

async function drag(page: Page, target: Locator, x: number, y: number) {
  const box = (await target.boundingBox())!;
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 3 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + x, start.y + y, { steps: 5 });
  await page.mouse.up();
}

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

  const before = await toy(page, "Server 2").boundingBox();
  await press("Shift+Tab");
  await tabTo(toy(page, "Server 2"));
  await press("ArrowLeft");
  expect((await toy(page, "Server 2").boundingBox())!.x).toBeLessThan(before!.x);

  await tabTo(button(page, "Run traffic"));
  await press("Enter");
  await page.clock.runFor(20_000);
  await expect(message(page)).toContainText("No requests were dropped");
});

test("a connection that isn't allowed is refused with a reason", async ({ page }) => {
  await connect(page, "Clients", "Database");

  await expect(message(page)).toContainText("Put a server between them");
  await expect(inspector(page).getByRole("listitem")).toHaveCount(1);
});

test("changing the design ends the run, and moving a component doesn't", async ({ page }) => {
  await button(page, "Run traffic").click();
  await page.clock.runFor(2_000);
  const before = (await toy(page, "Server").boundingBox())!;

  await drag(page, toy(page, "Server"), 0, 96);
  expect((await toy(page, "Server").boundingBox())!.y).toBeCloseTo(before.y + 96, 0);
  await expect(button(page, "Pause")).toBeVisible();

  await button(page, "Add server").click();
  await expect(button(page, "Run traffic")).toBeVisible();
});

test("a component dropped on another goes back", async ({ page }) => {
  const server = (await toy(page, "Server").boundingBox())!;
  const database = (await toy(page, "Database").boundingBox())!;

  await drag(page, toy(page, "Server"), database.x - server.x, 0);

  await expect(message(page)).toContainText("Leave some space");
  expect((await toy(page, "Server").boundingBox())!.x).toBeCloseTo(server.x, 0);
});

test("the inspector shows a component's figures and its load during a run", async ({ page }) => {
  await toy(page, "Server").click();
  await expect(inspector(page)).toContainText("500 per second");
  await expect(inspector(page)).toContainText("40 ms");
  await expect(inspector(page)).toContainText("$50");

  await button(page, "Run traffic").click();
  await page.clock.runFor(10_000);
  await expect(inspector(page)).toContainText("160% of capacity");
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
  await toy(page, "Database").click();
  await expect(message(page)).toContainText("Put a server between them");
});

test("components can use the whole mat on a large screen, and stay reachable on a smaller one", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1300 });
  const database = toy(page, "Database");
  const before = (await database.boundingBox())!;

  await drag(page, database, 120, 336);
  const moved = (await database.boundingBox())!;
  expect(moved.x).toBeCloseTo(before.x + 120, 0);
  expect(moved.y).toBeCloseTo(before.y + 336, 0);

  await page.setViewportSize({ width: 1280, height: 800 });
  await database.click();
  await expect(inspector(page)).toContainText("Database");
  const mat = (await page.locator(".mat").boundingBox())!;
  const shown = (await database.boundingBox())!;
  expect(shown.y + shown.height).toBeLessThanOrEqual(mat.y + mat.height);
});
