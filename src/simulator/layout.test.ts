import { expect, it } from "vitest";
import { cache, queue, server, worker } from "../content/parts";
import { add, isLayout, setTimeToLive, type Layout } from "./layout";

const start: Layout = {
  design: { components: [{ id: "clients", kind: "client", name: "Clients" }], connections: [] },
  positions: { clients: { column: 0, row: 0 } },
};
const withCache = add(add(start, server, { column: 8, row: 0 }).layout, cache, { column: 16, row: 0 }).layout;
const cacheIn = ({ design }: Layout) => design.components.find((c) => c.kind === "cache");

it("changing the time to live changes only that cache", () => {
  const changed = setTimeToLive(withCache, "cache", 5);

  expect(cacheIn(changed)).toMatchObject({ timeToLive: 5 });
  expect(cacheIn(withCache)).toMatchObject({ timeToLive: cache.timeToLive });
  expect(changed.design.components.slice(0, 2)).toEqual(withCache.design.components.slice(0, 2));
});

it("a saved design with a cache can be read back, unless its time to live is missing", () => {
  const saved = JSON.parse(JSON.stringify(withCache));
  expect(isLayout(saved)).toBe(true);
  delete saved.design.components[2].timeToLive;
  expect(isLayout(saved)).toBe(false);
});

it("a saved design with a queue and a worker can be read back", () => {
  const withQueue = add(add(start, queue, { column: 8, row: 0 }).layout, worker, { column: 16, row: 0 }).layout;
  expect(isLayout(JSON.parse(JSON.stringify(withQueue)))).toBe(true);
});
