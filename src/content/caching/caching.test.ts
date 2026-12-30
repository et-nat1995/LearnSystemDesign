import { describe, expect, it } from "vitest";
import { score } from "../../engine/challenge";
import { designProblem } from "../../engine/rules";
import { simulate, type Design, type Traffic } from "../../engine/simulate";
import { breakingNews } from "./challenge";
import { cache, database, loadBalancer, server } from "./parts";
import { warmUp } from "./warm-up";

const { scenario, rules } = breakingNews;

interface Shape {
  servers: number;
  /** One for each cache. The servers take turns to be connected to them. */
  timesToLive?: number[];
  databases?: number;
}

/** Servers behind a load balancer, with their caches and databases. */
function build({ servers, timesToLive = [], databases = 1 }: Shape): Design {
  const named = (name: string, count: number) => Array.from({ length: count }, (_, i) => `${name}-${i + 1}`);
  const serverIds = named("server", servers);
  const cacheIds = named("cache", timesToLive.length);
  const databaseIds = named("database", databases);
  return {
    components: [
      { id: "clients", kind: "client", name: "Clients" },
      { ...loadBalancer, id: "balancer" },
      ...serverIds.map((id) => ({ ...server, id })),
      ...cacheIds.map((id, i) => ({ ...cache, id, timeToLive: timesToLive[i]! })),
      ...databaseIds.map((id) => ({ ...database, id })),
    ],
    connections: [
      { from: "clients", to: "balancer" },
      ...serverIds.flatMap((id, i) => [
        { from: "balancer", to: id },
        ...(cacheIds.length > 0 ? [{ from: id, to: cacheIds[i % cacheIds.length]! }] : []),
        { from: id, to: databaseIds[i % databases]! },
      ]),
    ],
  };
}

function measure(shape: Shape, traffic: Traffic) {
  const run = simulate(build(shape), traffic);
  const { stars, targets, totalCost } = score(run, rules);
  const [slowest, dropped, stalest] = targets.map((t) => t.measured);
  return { stars, slowest: slowest!, dropped: dropped!, stalest: stalest!, totalCost, end: run.snapshots.at(-1)! };
}

describe("the warm-up", () => {
  const attempt = (shape: Shape) => measure(shape, warmUp.traffic);

  it("fails as first presented, because the database drops requests while the servers cope", () => {
    const end = simulate(warmUp.design, warmUp.traffic).snapshots.at(-1)!;

    expect(end.components.database!.state).toBe("failing");
    expect(end.components.server!.state).toBe("busy");
    expect(end.failed).toBeGreaterThan(0);
  });

  it("isn't helped by more servers", () => {
    expect(attempt({ servers: 5 }).dropped).toBeCloseTo(attempt({ servers: 2 }).dropped);
  });

  it.each([1, 5, 10, 30, 60])("is fixed by a cache that keeps answers for %i s", (timeToLive) => {
    expect(attempt({ servers: 2, timesToLive: [timeToLive] }).dropped).toBe(0);
  });
});

describe("the challenge", () => {
  const attempt = (shape: Shape) => measure(shape, scenario.traffic);

  it("can be run as first presented, but isn't beaten", () => {
    expect(designProblem(scenario.design)).toBeUndefined();
    expect(score(simulate(scenario.design, scenario.traffic), rules).stars).toBe(0);
  });

  it.each([
    { servers: 2, stars: 0 },
    { servers: 3, stars: 3 },
    { servers: 4, stars: 2 },
    { servers: 5, stars: 1 },
    { servers: 6, stars: 0 },
  ])("$servers servers with a cache earn $stars stars", ({ servers, stars }) => {
    expect(attempt({ servers, timesToLive: [10] }).stars).toBe(stars);
  });

  it.each([
    { timeToLive: 1, stars: 0 },
    { timeToLive: 5, stars: 3 },
    { timeToLive: 10, stars: 3 },
    { timeToLive: 30, stars: 0 },
    { timeToLive: 60, stars: 0 },
  ])("three servers and a time to live of $timeToLive s earn $stars stars", ({ timeToLive, stars }) => {
    expect(attempt({ servers: 3, timesToLive: [timeToLive] }).stars).toBe(stars);
  });

  it("isn't beaten without a cache, unless every server has a database, which goes over the budget", () => {
    expect(attempt({ servers: 5 }).stars).toBe(0);
    expect(attempt({ servers: 3, databases: 3 })).toMatchObject({ stars: 0, dropped: 0, stalest: 0, totalCost: 450 });
  });
});

// If one of these fails, correct the numbers in defence.tsx as well.
describe("the numbers the model answer quotes", () => {
  const attempt = (shape: Shape) => measure(shape, scenario.traffic);
  const keeping = (timeToLive: number) => attempt({ servers: 3, timesToLive: [timeToLive] });

  it("traffic peaks at 1,800 and settles at 1,400, which is 233% of what the database finishes", () => {
    expect(Math.max(...scenario.traffic.rates.map((r) => r.requestsPerSecond))).toBe(1800);
    expect(keeping(10).end.requestsPerSecond).toBe(1400);
    expect([server.capacity, database.capacity]).toEqual([500, 600]);
    expect(1400 / database.capacity).toBeCloseTo(2.33);
  });

  it("two servers drop about 17%", () => {
    expect(attempt({ servers: 2, timesToLive: [10] }).dropped).toBeCloseTo(0.17, 2);
  });

  it.each([
    { timeToLive: 1, hitRate: 0.26, databaseLoad: 1.73, dropped: 0.245 },
    { timeToLive: 5, hitRate: 0.64, databaseLoad: 0.84, dropped: 0 },
    { timeToLive: 10, hitRate: 0.78, databaseLoad: 0.51, dropped: 0 },
  ])("keeping answers for $timeToLive s", ({ timeToLive, hitRate, databaseLoad, dropped }) => {
    const result = keeping(timeToLive);

    expect(result.end.components["cache-1"]!.hitRate).toBeCloseTo(hitRate, 2);
    expect(result.end.components["database-1"]!.load).toBeCloseTo(databaseLoad, 2);
    expect(result.dropped).toBeCloseTo(dropped, 2);
    expect(result.totalCost).toBe(310);
  });

  it("a database for each server costs 40 more than the budget", () => {
    expect(attempt({ servers: 3, databases: 3 }).totalCost - rules.budget).toBe(40);
  });
});
