import { expect, test, type Page } from "@playwright/test";
import { boxOf, button, choose, connect, details, message, nextOffer, run, toy } from "./simulator";

const targets = (page: Page) => page.getByRole("group", { name: "Targets" });

test("the queues chapter can be played from the warm-up to the defence", async ({ page }) => {
  test.slow(); // four full runs
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("link", { name: /Queues/ }).click();

  await run(page);
  await expect(message(page)).toContainText("The waiting line for the worker filled up, so 858 requests were dropped");
  await expect(message(page)).toContainText("A queue between the server and the worker");

  // The same server and worker, with a queue between them.
  await choose(page, "Server");
  await button(page, "Disconnect the server from the worker").click();
  await button(page, "Add queue").click();
  await connect(page, "Server", "Queue");
  await expect(message(page)).toContainText("Connect the queue to a worker");
  await connect(page, "Queue", "Worker");
  await run(page);
  await expect(message(page)).toContainText("No requests were dropped. 1,134 jobs are still waiting in the queue.");
  await nextOffer(page).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Why the client shouldn't wait");
  await button(page, "Continue to the challenge").click();

  // Two servers that share a queue, with two workers.
  await choose(page, "Clients");
  await button(page, "Disconnect the clients from the server").click();
  await choose(page, "Server");
  await button(page, "Disconnect the server from the worker").click();
  await button(page, "Add load balancer").click();
  await button(page, "Add server").click();
  await button(page, "Add queue").click();
  await button(page, "Add worker").click();
  await connect(page, "Clients", "Load balancer");
  for (const server of ["Server", "Server 2"]) {
    await connect(page, "Load balancer", server);
    await connect(page, server, "Queue");
  }
  for (const worker of ["Worker", "Worker 2"]) await connect(page, "Queue", worker);
  await run(page);
  await expect(targets(page).getByText("Missed: 21 seconds at the slowest")).toBeVisible();
  await expect(message(page)).toContainText("More workers would finish them sooner");

  await button(page, "Add worker").click();
  await connect(page, "Queue", "Worker 3");
  await run(page);
  await expect(message(page)).toContainText("Challenge beaten with 3 stars");
  await choose(page, "Queue");
  await expect(details(page)).toContainText("Waiting319 of 10,000");
  await expect(toy(page, "Worker 3")).toBeVisible();
  await nextOffer(page).click();

  await expect(page.getByRole("img", { name: /^Your design/ })).toHaveAccessibleName(/2 servers, 1 queue and 3 workers/);
  await page.getByRole("textbox", { name: "Your defence" }).fill("Fans need an answer at once, and the ticket soon after.");
  await button(page, "Submit defence").click();
  await expect(page.getByRole("region", { name: "Model answer" })).toBeVisible();
  await button(page, "Finish the chapter").click();
  await expect(page.getByRole("link", { name: /Queues/ })).toContainText("4 of 4 steps finished");
  await expect(page.getByRole("link", { name: /Queues/ })).toContainText("3 of 3 stars");
});

test("the course map lists the chapters that come after queues", async ({ page }) => {
  await page.goto("/");
  const soon = page.getByRole("listitem").filter({ hasText: "Coming soon" });
  await expect(soon.getByRole("heading")).toHaveText(["Replicas and sharding", "Handling failure", "Rate limiting"]);
});

for (const width of [360, 1024, 1440]) {
  test(`every chapter on the course map is in view at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");

    for (const chapter of await page.locator(".chapter-toy").all()) {
      const box = await boxOf(chapter);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
  });
}
