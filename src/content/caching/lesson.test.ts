import { describe, expect, it } from "vitest";
import { simulate, type Design } from "../../engine/simulate";
import { cache, database } from "./parts";
import { warmUp } from "./warm-up";

/** The warm-up's design with a cache that both servers use. */
const withCache = (timeToLive: number): Design => ({
  components: [...warmUp.design.components, { ...cache, id: "cache", timeToLive }],
  connections: [...warmUp.design.connections, { from: "server", to: "cache" }, { from: "server-2", to: "cache" }],
});

function run(design: Design) {
  const { snapshots, totalCost } = simulate(design, warmUp.traffic);
  const end = snapshots.at(-1)!;
  const { server, database: data, cache: used } = end.components;
  return { snapshots, totalCost, end, server: server!, data: data!, cache: used };
}

// If one of these fails, correct the numbers in lesson.tsx as well.
describe("the numbers the lesson quotes", () => {
  it("the database is asked for 150% and drops requests, while the servers are 90% busy", () => {
    const { snapshots, totalCost, end, server, data } = run(warmUp.design);

    expect(end.requestsPerSecond).toBe(900);
    expect(database.capacity).toBe(600);
    expect(server.load).toBeCloseTo(0.9);
    expect(data.load).toBeCloseTo(1.5);
    expect(snapshots.find((s) => s.components.database!.waiting > 0)!.second).toBeCloseTo(3.5);
    expect(snapshots.find((s) => s.failed > 0)!.second).toBe(8);
    expect(Math.round(end.failed)).toBe(2071);
    expect(Math.round(end.sent)).toBe(11365);
    expect(snapshots[0]!.responseTimeMs).toBe(105);
    expect(Math.round(end.responseTimeMs)).toBe(1772);
    expect(totalCost).toBe(220);
  });

  it("clients ask for 1,000 different answers, each about once a second", () => {
    expect(warmUp.traffic.differentAnswers).toBe(1000);
  });

  it.each([
    { timeToLive: 1, hitRate: 0.47, databaseLoad: 0.79, reachDatabase: 474 },
    { timeToLive: 10, hitRate: 0.9, databaseLoad: 0.15, reachDatabase: 90 },
    { timeToLive: 60, hitRate: 0.98, databaseLoad: 0.03, reachDatabase: 16 },
  ])("keeping answers for $timeToLive s", ({ timeToLive, hitRate, databaseLoad, reachDatabase }) => {
    const { data, cache: used } = run(withCache(timeToLive));

    expect(used!.hitRate).toBeCloseTo(hitRate, 2);
    expect(data.load).toBeCloseTo(databaseLoad, 2);
    expect(Math.round(data.load * database.capacity)).toBe(reachDatabase);
  });

  it("a cache that keeps answers for 10 s brings answers down to 53 ms, for 40 more", () => {
    const { end, totalCost, cache: used } = run(withCache(10));

    expect(end.responseTimeMs).toBeCloseTo(53, 0);
    expect(used!.load).toBeCloseTo(0.09);
    expect(totalCost).toBe(260);
    expect([cache.cost, cache.delayMs]).toEqual([40, 2]);
  });
});
