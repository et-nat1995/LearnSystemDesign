import { describe, expect, it } from "vitest";
import { score } from "../../engine/challenge";
import { designProblem } from "../../engine/rules";
import { simulate, type Design, type Traffic } from "../../engine/simulate";
import { loadBalancer, queue, server, worker } from "../parts";
import { ticketSale } from "./challenge";
import { warmUp } from "./warm-up";

const { scenario, rules } = ticketSale;

interface Shape {
  servers: number;
  workers: number;
  /** Without one, the servers take turns to be connected to the workers. */
  queued?: boolean;
}

/** Servers behind a load balancer, with workers behind them. */
function build({ servers, workers, queued = true }: Shape): Design {
  const named = (name: string, count: number) => Array.from({ length: count }, (_, i) => `${name}-${i + 1}`);
  const serverIds = named("server", servers);
  const workerIds = named("worker", workers);
  return {
    components: [
      { id: "clients", kind: "client", name: "Clients" },
      { ...loadBalancer, id: "balancer" },
      ...serverIds.map((id) => ({ ...server, id })),
      ...(queued ? [{ ...queue, id: "queue" }] : []),
      ...workerIds.map((id) => ({ ...worker, id })),
    ],
    connections: [
      { from: "clients", to: "balancer" },
      ...serverIds.map((id) => ({ from: "balancer", to: id })),
      ...serverIds.map((id, i) => ({ from: id, to: queued ? "queue" : workerIds[i % workers]! })),
      ...(queued ? workerIds.map((id) => ({ from: "queue", to: id })) : []),
    ],
  };
}

function measure(shape: Shape, traffic: Traffic) {
  const run = simulate(build(shape), traffic);
  const { stars, targets, totalCost } = score(run, rules);
  const [slowest, dropped, slowestJob] = targets.map((t) => t.measured);
  return { stars, slowest: slowest!, dropped: dropped!, slowestJob: slowestJob!, totalCost, snapshots: run.snapshots };
}

describe("the warm-up", () => {
  it("fails as first presented, because the worker drops jobs while the server copes", () => {
    const { snapshots } = simulate(warmUp.design, warmUp.traffic);

    expect(snapshots.some((now) => now.components.worker!.state === "failing")).toBe(true);
    expect(snapshots.every((now) => ["calm", "busy"].includes(now.components.server!.state))).toBe(true);
    expect(snapshots.at(-1)!.failed).toBeGreaterThan(0);
  });

  it("is fixed by a queue, with the same server and worker", () => {
    const { dropped, slowest } = measure({ servers: 1, workers: 1 }, warmUp.traffic);

    expect(dropped).toBe(0);
    expect(slowest).toBeLessThan(100);
  });
});

describe("the challenge", () => {
  const attempt = (shape: Shape) => measure(shape, scenario.traffic);

  it("can be run as first presented, but isn't beaten", () => {
    expect(designProblem(scenario.design)).toBeUndefined();
    expect(score(simulate(scenario.design, scenario.traffic), rules).stars).toBe(0);
  });

  it.each([
    { workers: 1, stars: 0 },
    { workers: 2, stars: 0 },
    { workers: 3, stars: 3 },
    { workers: 4, stars: 2 },
    { workers: 5, stars: 1 },
    { workers: 6, stars: 0 },
  ])("two servers, a queue and $workers workers earn $stars stars", ({ workers, stars }) => {
    expect(attempt({ servers: 2, workers }).stars).toBe(stars);
  });

  it("isn't beaten by two workers, only because tickets are late", () => {
    const { slowest, dropped, slowestJob } = attempt({ servers: 2, workers: 2 });

    expect(slowest).toBeLessThanOrEqual(400);
    expect(dropped).toBe(0);
    expect(slowestJob).toBeGreaterThan(10);
  });

  it("isn't beaten by one server, however many workers it has", () => {
    expect(attempt({ servers: 1, workers: 4 }).stars).toBe(0);
  });

  it.each([1, 2, 3, 4, 5, 6])("isn't beaten without a queue by %i servers, each with a worker", (count) => {
    expect(attempt({ servers: count, workers: count, queued: false }).stars).toBe(0);
  });

  it("needs six workers without a queue, which costs $200 more than the budget", () => {
    const results = [5, 6].map((count) => attempt({ servers: count, workers: count, queued: false }));

    expect(results[0]!.slowest).toBeGreaterThan(400);
    expect(results[1]!).toMatchObject({ dropped: 0, totalCost: 570 });
    expect(results[1]!.slowest).toBeLessThanOrEqual(400);
    expect(570 - rules.budget).toBe(200);
  });
});
