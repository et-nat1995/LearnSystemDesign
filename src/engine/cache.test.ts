import { describe, expect, it } from "vitest";
import { score } from "./challenge";
import { connectionProblem, designProblem } from "./rules";
import { simulate, type Component, type Design, type Traffic } from "./simulate";

const working = { capacity: 1000, delayMs: 10, cost: 10, queueLimit: 100 };
const component = (id: string, kind: "server" | "load-balancer" | "database"): Component => ({ ...working, id, kind, name: id });
const cacheKeeping = (timeToLive: number): Component => ({ ...working, id: "cache", kind: "cache", name: "Cache", delayMs: 2, timeToLive });

const design = (components: Component[], ...connections: [from: string, to: string][]): Design => ({
  components: [{ id: "clients", kind: "client", name: "Clients" }, ...components],
  connections: connections.map(([from, to]) => ({ from, to })),
});
/** One server that uses a cache and a database. */
const cached = (timeToLive: number) =>
  design(
    [component("server", "server"), cacheKeeping(timeToLive), component("database", "database")],
    ["clients", "server"],
    ["server", "cache"],
    ["server", "database"],
  );
const steady = (requestsPerSecond: number, differentAnswers?: number, seconds = 120): Traffic => ({
  seconds,
  rates: [{ second: 0, requestsPerSecond }],
  differentAnswers,
});
const endOf = (of: Design, traffic: Traffic) => simulate(of, traffic).snapshots.at(-1)!;

describe("a cache", () => {
  it("starts empty, so the database gets the first requests", () => {
    const { snapshots } = simulate(cached(10), steady(500, 100));

    expect(snapshots[0]!.components.cache!.hitRate).toBe(0);
    expect(snapshots[0]!.components.database!.load).toBeCloseTo(0.5);
  });

  it.each([
    // Each answer is asked for once a second. It is fetched, then answers for its time to live.
    { timeToLive: 1, hitRate: 1 / 2 },
    { timeToLive: 9, hitRate: 9 / 10 },
  ])("that keeps answers for $timeToLive s settles at a hit rate of $hitRate", ({ timeToLive, hitRate }) => {
    const end = endOf(cached(timeToLive), steady(500, 500));

    expect(end.components.cache!.hitRate).toBeCloseTo(hitRate, 3);
    expect(end.components.database!.load).toBeCloseTo(0.5 * (1 - hitRate), 3);
    // Every request asks the cache, and only the misses wait for the database.
    expect(end.responseTimeMs).toBeCloseTo(10 + 2 + 10 * (1 - hitRate), 1);
  });

  it("answers more when the same few answers are asked for", () => {
    const hitRate = (differentAnswers?: number) => endOf(cached(5), steady(500, differentAnswers)).components.cache!.hitRate!;

    expect(hitRate(100)).toBeGreaterThan(hitRate(1000));
    expect(hitRate(undefined)).toBe(0);
  });

  it("never loses or repeats a request", () => {
    const { passed, sent, failed } = endOf(cached(5), steady(500, 1000));
    const [toServer, toCache, toDatabase] = passed;

    expect(failed).toBe(0);
    expect(toServer).toBeCloseTo(sent);
    expect(toCache).toBeCloseTo(sent);
    expect(toDatabase).toBeLessThan(sent / 2);
  });

  it("can be shared, and sends each server's misses to that server's own database", () => {
    const shared = design(
      [
        component("balancer", "load-balancer"),
        component("a", "server"),
        component("b", "server"),
        cacheKeeping(1),
        component("a-data", "database"),
        component("b-data", "database"),
      ],
      ["clients", "balancer"],
      ["balancer", "a"],
      ["balancer", "b"],
      ["a", "cache"],
      ["b", "cache"],
      ["a", "a-data"],
      ["b", "b-data"],
    );
    const { components } = endOf(shared, steady(500, 500));

    expect(components.cache!.load).toBeCloseTo(0.5);
    expect(components["a-data"]!.load).toBeCloseTo(0.125, 3);
    expect(components["b-data"]!.load).toBeCloseTo(0.125, 3);
  });

  it("gives the same result whatever order the design is listed in", () => {
    const { components, connections } = cached(5);
    const reversed = { components: components.toReversed(), connections };

    expect(simulate(reversed, steady(500, 1000)).snapshots).toEqual(simulate(cached(5), steady(500, 1000)).snapshots);
  });
});

describe("the age of answers", () => {
  const judge = (of: Design) =>
    score(simulate(of, steady(100, 100, 5)), {
      targets: [{ measure: "stalest-answer-s", atMost: 10 }],
      budget: 1000,
      starCosts: [500, 100],
    }).targets[0];

  it("is judged by the time to live", () => {
    expect(judge(cached(10))).toMatchObject({ measured: 10, met: true });
    expect(judge(cached(30))).toMatchObject({ measured: 30, met: false });
  });

  it("is nothing without a cache, or with one that isn't used", () => {
    const { components, connections } = cached(30);
    expect(judge({ components, connections: connections.filter((c) => c.to !== "cache") })).toMatchObject({ measured: 0, met: true });
  });
});

describe("connecting a cache", () => {
  const { components } = cached(5);
  const empty = design([...components.slice(1), component("balancer", "load-balancer"), { ...cacheKeeping(5), id: "cache-2" }]);
  const problem = (from: string, to: string, ...existing: [string, string][]) =>
    connectionProblem({ ...empty, connections: existing.map(([a, b]) => ({ from: a, to: b })) }, { from, to });

  it("lets a server use one cache as well as one database", () => {
    expect(problem("server", "cache", ["server", "database"])).toBeUndefined();
    expect(problem("server", "database", ["server", "cache"])).toBeUndefined();
    expect(problem("server", "cache-2", ["server", "cache"])).toContain("one cache");
  });

  it.each([
    ["clients", "cache", "Put a server between them"],
    ["balancer", "cache", "only sends requests to servers"],
    ["cache", "database", "connect the server to both"],
  ])("refuses %s to %s and says why", (from, to, reason) => {
    expect(problem(from, to)).toContain(reason);
  });

  it("isn't enough without a database", () => {
    const { connections } = cached(5);
    expect(designProblem({ components, connections: connections.slice(0, 2) })).toContain("a cache starts empty");
  });
});
