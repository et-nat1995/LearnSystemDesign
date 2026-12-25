import type { Page } from "@playwright/test";

export const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });
export const toy = (page: Page, name: string) =>
  page.getByRole("group", { name: "Design" }).getByRole("button", { name: new RegExp(`^${name}(:|$)`) });
export const message = (page: Page) => page.getByRole("status");

export async function connect(page: Page, from: string, to: string) {
  await toy(page, from).click();
  await button(page, "Connect to…").click();
  await toy(page, to).click();
}
