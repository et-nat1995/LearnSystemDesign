import type { Locator, Page } from "@playwright/test";

export const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });
export const toy = (page: Page, name: string) =>
  page.getByRole("group", { name: "Design" }).getByRole("button", { name: new RegExp(`^${name}(:|$)`) });
export const message = (page: Page) => page.getByRole("status");

export const mat = (page: Page) => page.locator(".mat");
export const boxOf = async (target: Locator) => (await target.boundingBox())!;

export async function drag(page: Page, target: Locator, x: number, y: number) {
  const box = await boxOf(target);
  await dragFrom(page, { x: box.x + box.width / 2, y: box.y + box.height / 3 }, x, y);
}

/** Drags the mat by an empty spot at its bottom, left or right, so there is room to move. */
export async function panBy(page: Page, x: number, y: number) {
  await mat(page).scrollIntoViewIfNeeded();
  const box = await boxOf(mat(page));
  await dragFrom(page, { x: x > 0 ? box.x + 20 : box.x + box.width - 20, y: box.y + box.height - 20 }, x, y);
}

async function dragFrom(page: Page, start: { x: number; y: number }, x: number, y: number) {
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + x, start.y + y, { steps: 5 });
  await page.mouse.up();
}

export async function connect(page: Page, from: string, to: string) {
  await toy(page, from).click();
  await button(page, "Connect to…").click();
  await toy(page, to).click();
}
