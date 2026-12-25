import type { Locator, Page } from "@playwright/test";

export const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });
export const toy = (page: Page, name: string) =>
  page.getByRole("group", { name: "Design" }).getByRole("button", { name: new RegExp(`^${name}(:|$)`) });
export const message = (page: Page) => page.getByRole("status");

/** The offer to continue, which sits beside the result message rather than in the top left panel. */
export const nextOffer = (page: Page) => page.locator(".controls").getByRole("button", { name: /^Continue to the / });
export const mat = (page: Page) => page.locator(".mat");
/** The part of the mat that no panel covers. */
export const clearArea = (page: Page) => page.locator(".clear-area");
export const details = (page: Page) => page.getByRole("region", { name: "Details" });
export const boxOf = async (target: Locator) => (await target.boundingBox())!;

export async function drag(page: Page, target: Locator, x: number, y: number) {
  const box = await boxOf(target);
  await dragFrom(page, { x: box.x + box.width / 2, y: box.y + box.height / 3 }, x, y);
}

/** Drags the mat by an empty spot at the bottom of the clear area, left or right, so there is room to move. */
export async function panBy(page: Page, x: number, y: number) {
  const box = await boxOf(clearArea(page));
  await dragFrom(page, { x: x > 0 ? box.x + 20 : box.x + box.width - 20, y: box.y + box.height - 20 }, x, y);
}

async function dragFrom(page: Page, start: { x: number; y: number }, x: number, y: number) {
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + x, start.y + y, { steps: 5 });
  await page.mouse.up();
}

/** Clicks a Component. Focusing it first slides it out from behind any panel. */
export async function choose(page: Page, name: string) {
  await toy(page, name).focus();
  await toy(page, name).click();
}

export async function connect(page: Page, from: string, to: string) {
  await choose(page, from);
  await button(page, "Connect to…").click();
  await choose(page, to);
}
