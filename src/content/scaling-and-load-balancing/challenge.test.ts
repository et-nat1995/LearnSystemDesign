import { describe, expect, it } from "vitest";
import { score } from "../../engine/challenge";
import { designProblem } from "../../engine/rules";
import { simulate, type Design } from "../../engine/simulate";
import { database, loadBalancer, server } from "../parts";
import { lunchtimeRush } from "./challenge";

const { scenario, rules } = lunchtimeRush;
const attempt = (design: Design) => score(simulate(design, scenario.traffic), rules);

/** A load balancer sharing the traffic between this many servers. */
function balanced(servers: number): Design {
  const ids = Array.from({ length: servers }, (_, i) => `server-${i + 1}`);
  return {
    components: [
      { id: "clients", kind: "client", name: "Clients" },
      { ...loadBalancer, id: "balancer" },
      ...ids.map((id) => ({ ...server, id })),
      { ...database, id: "database" },
    ],
    connections: [
      { from: "clients", to: "balancer" },
      ...ids.flatMap((id) => [
        { from: "balancer", to: id },
        { from: id, to: "database" },
      ]),
    ],
  };
}

it("the challenge can be run as first presented, but isn't beaten", () => {
  expect(designProblem(scenario.design)).toBeUndefined();
  expect(attempt(scenario.design).stars).toBe(0);
});

it.each([
  { servers: 2, stars: 0 },
  { servers: 3, stars: 3 },
  { servers: 4, stars: 2 },
  { servers: 5, stars: 1 },
])("$servers servers behind a load balancer earn $stars stars", ({ servers, stars }) => {
  expect(attempt(balanced(servers)).stars).toBe(stars);
});

it("six servers meet every target but go over the budget", () => {
  const result = attempt(balanced(6));

  expect(result.targets.every((t) => t.met)).toBe(true);
  expect(result).toMatchObject({ withinBudget: false, stars: 0 });
});

// If one of these fails, correct the numbers in defence.tsx as well.
describe("the numbers the model answer quotes", () => {
  const measured = (servers: number) => {
    const { snapshots } = simulate(balanced(servers), scenario.traffic);
    const { targets, totalCost } = attempt(balanced(servers));
    const [slowest, dropped] = targets.map((t) => t.measured);
    return { slowest, dropped, totalCost, end: snapshots.at(-1)! };
  };

  it("traffic peaks at 1,800 and settles at 1,300, for servers that finish 500 and a database that finishes 2,000", () => {
    expect(Math.max(...scenario.traffic.rates.map((r) => r.requestsPerSecond))).toBe(1800);
    expect(measured(3).end.requestsPerSecond).toBe(1300);
    expect([server.capacity, database.capacity]).toEqual([500, 2000]);
  });

  it("two servers stay at 130% and drop about 13%", () => {
    const { dropped, totalCost, end } = measured(2);
    expect(end.components["server-1"]!.load).toBeCloseTo(1.3);
    expect(dropped).toBeCloseTo(0.13, 2);
    expect(totalCost).toBe(220);
  });

  it("three servers answer everything, in 325 ms at worst", () => {
    expect(measured(3)).toMatchObject({ slowest: 325, dropped: 0, totalCost: 270 });
  });

  it("four servers answer everything in 55 ms", () => {
    expect(measured(4)).toMatchObject({ slowest: 55, dropped: 0, totalCost: 320 });
  });
});
