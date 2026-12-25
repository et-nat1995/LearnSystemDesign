import { describe, expect, it } from "vitest";
import { score, type Challenge } from "./challenge";
import { simulate, type Design, type Traffic } from "./simulate";

const challenge: Challenge = {
  targets: [
    { measure: "slowest-response-ms", atMost: 500 },
    { measure: "error-rate", atMost: 0.1 },
  ],
  budget: 200,
  starCosts: [150, 100],
};

// One server handling 100 requests per second, with room for 200 to wait.
const design = (serverCost: number): Design => ({
  components: [
    { id: "clients", kind: "client", name: "Clients" },
    { id: "server", kind: "server", name: "Server", capacity: 100, delayMs: 40, cost: serverCost, queueLimit: 200 },
    { id: "database", kind: "database", name: "Database", capacity: 1000, delayMs: 10, cost: 50, queueLimit: 500 },
  ],
  connections: [
    { from: "clients", to: "server" },
    { from: "server", to: "database" },
  ],
});
const steady = (requestsPerSecond: number, seconds = 10): Traffic => ({
  seconds,
  rates: [{ second: 0, requestsPerSecond }],
});
const attempt = (serverCost: number, traffic: Traffic) => score(simulate(design(serverCost), traffic), challenge);

describe("stars for a design that meets every target", () => {
  it.each([
    { total: 100, stars: 3 },
    { total: 101, stars: 2 },
    { total: 150, stars: 2 },
    { total: 151, stars: 1 },
    { total: 200, stars: 1 },
  ])("a total cost of $total earns $stars", ({ total, stars }) => {
    expect(attempt(total - 50, steady(60))).toMatchObject({ withinBudget: true, stars });
  });

  it("are not awarded over the budget", () => {
    const result = attempt(151, steady(60));

    expect(result.targets.every((t) => t.met)).toBe(true);
    expect(result).toMatchObject({ totalCost: 201, withinBudget: false, stars: 0 });
  });
});

describe("targets", () => {
  it("are each met or missed on their own", () => {
    // 50 more arrive each second than are finished, so 100 wait after 2 seconds and none are dropped.
    const result = attempt(50, steady(150, 2));

    expect(result.targets).toMatchObject([
      { measured: 1050, met: false },
      { measured: 0, met: true },
    ]);
    expect(result.stars).toBe(0);
  });

  it("count requests dropped over the whole run", () => {
    // The queue fills after 4 seconds. Then 50 a second are dropped: 300 of the 1,500 sent.
    expect(attempt(50, steady(150)).targets[1]).toMatchObject({ measured: 0.2, met: false });
  });

  it("judge the slowest moment, even if the run recovers", () => {
    const burst: Traffic = {
      seconds: 10,
      rates: [
        { second: 0, requestsPerSecond: 200 },
        { second: 0.9, requestsPerSecond: 200 },
        { second: 1, requestsPerSecond: 20 },
      ],
    };
    // 100 were waiting after 1 second, which is a second's work.
    expect(attempt(50, burst).targets[0]).toMatchObject({ measured: 1050, met: false });
  });
});
