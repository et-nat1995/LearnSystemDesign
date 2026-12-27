import { describe, expect, it } from "vitest";
import { simulate, type Design } from "../../engine/simulate";
import { database, loadBalancer, server } from "../parts";
import { warmUp } from "./warm-up";

it("the warm-up fails as first presented, because its one server drops requests", () => {
  const end = simulate(warmUp.design, warmUp.traffic).snapshots.at(-1)!;

  expect(end.failed).toBeGreaterThan(0);
  expect(end.components.server!.state).toBe("failing");
  expect(end.components.database!.state).toBe("calm");
});

// If one of these fails, correct the numbers in lesson.tsx as well.
describe("the numbers the lesson quotes", () => {
  const run = (design: Design) => {
    const { snapshots, totalCost } = simulate(design, warmUp.traffic);
    const slowest = Math.max(...snapshots.map((s) => s.responseTimeMs));
    return { snapshots, totalCost, slowest, end: snapshots.at(-1)! };
  };
  const balanced = (servers: string[]): Design => ({
    components: [
      { id: "clients", kind: "client", name: "Clients" },
      { ...loadBalancer, id: "load-balancer" },
      ...servers.map((id) => ({ ...server, id })),
      { ...database, id: "database" },
    ],
    connections: [
      { from: "clients", to: "load-balancer" },
      ...servers.flatMap((id) => [
        { from: "load-balancer", to: id },
        { from: id, to: "database" },
      ]),
    ],
  });

  it("one server passes its capacity after 3 seconds and fills its queue before 8", () => {
    const { snapshots, slowest, totalCost, end } = run(warmUp.design);

    expect(server.capacity).toBe(500);
    expect(end.requestsPerSecond).toBe(800);
    expect(snapshots.find((s) => s.components.server!.load > 1)!.second).toBeCloseTo(3.1);
    expect(snapshots.find((s) => s.failed > 0)!.second).toBeCloseTo(7.8);
    expect(snapshots[0]!.responseTimeMs).toBe(50);
    expect(slowest).toBe(2050);
    expect(Math.round(end.failed)).toBe(2135);
    expect(Math.round(end.sent)).toBe(10170);
    expect(end.components.database!.load).toBeCloseTo(0.25);
    expect(totalCost).toBe(140);
    expect([server.cost, loadBalancer.cost]).toEqual([50, 30]);
  });

  it("a load balancer with two servers answers everything in 55 ms", () => {
    const { slowest, totalCost, end } = run(balanced(["server", "server-2"]));

    expect(end.components["load-balancer"]!.load).toBeCloseTo(0.16);
    expect(end.components.database!.load).toBeCloseTo(0.4);

    expect(end.failed).toBe(0);
    expect(slowest).toBe(55);
    expect(end.components.server!.load).toBeCloseTo(0.8);
    expect(totalCost).toBe(220);
  });

  it("a load balancer in front of one server drops just as many requests", () => {
    const { totalCost, end } = run(balanced(["server"]));

    expect(Math.round(end.failed)).toBe(2135);
    expect(totalCost).toBe(170);
  });
});
