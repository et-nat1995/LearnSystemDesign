import { describe, expect, it } from "vitest";
import { score } from "./challenge";
import { connectionProblem, designProblem } from "./rules";
import { simulate, type Component, type Design, type Traffic } from "./simulate";

const working = { capacity: 1000, delayMs: 10, cost: 10, queueLimit: 1000 };
const server = (id = "server"): Component => ({ ...working, id, kind: "server", name: id });
const balancer: Component = { ...working, id: "balancer", kind: "load-balancer", name: "balancer" };
const queue = (id = "queue"): Component => ({ ...working, id, kind: "queue", name: id, delayMs: 5 });
/** Finishes 100 jobs a second, each in 200 ms. */
const worker = (id = "worker"): Component => ({ ...working, id, kind: "worker", name: id, capacity: 100, delayMs: 200 });

const design = (components: Component[], ...connections: [from: string, to: string][]): Design => ({
  components: [{ id: "clients", kind: "client", name: "Clients" }, ...components],
  connections: connections.map(([from, to]) => ({ from, to })),
});
const direct = design([server(), worker()], ["clients", "server"], ["server", "worker"]);
const queued = design([server(), queue(), worker()], ["clients", "server"], ["server", "queue"], ["queue", "worker"]);
const twoWorkers = design(
  [server(), queue(), worker(), worker("worker-2")],
  ["clients", "server"],
  ["server", "queue"],
  ["queue", "worker"],
  ["queue", "worker-2"],
);
/** A steady rate, which stops after `until` seconds if that is given. */
const traffic = (requestsPerSecond: number, seconds: number, until?: number): Traffic => ({
  seconds,
  rates: [
    { second: 0, requestsPerSecond },
    ...(until === undefined ? [] : [{ second: until, requestsPerSecond }, { second: until + 0.1, requestsPerSecond: 0 }]),
  ],
});
const endOf = (of: Design, sent: Traffic) => simulate(of, sent).snapshots.at(-1)!;

describe("a server connected straight to a worker", () => {
  it("waits for the job, so the client does too", () => {
    expect(endOf(direct, traffic(50, 5))).toMatchObject({ responseTimeMs: 210, jobSeconds: 0.2, failed: 0 });
  });

  it("makes clients wait longer, then drops jobs, when there are more than the worker can finish", () => {
    // 200 a second too many, so the waiting line of 1,000 is full after 5 seconds.
    expect(endOf(direct, traffic(300, 4)).responseTimeMs).toBeCloseTo(10 + 200 + 8000);
    expect(endOf(direct, traffic(300, 10)).failed).toBeCloseTo(1000);
  });
});

describe("a queue", () => {
  it("lets the client go once the job is queued, however long the job waits", () => {
    const end = endOf(queued, traffic(300, 4));

    expect(end.responseTimeMs).toBe(15);
    expect(end.components.queue!.waiting).toBeCloseTo(800);
    expect(end.jobSeconds).toBeCloseTo(8 + 0.2);
  });

  it("is emptied after the burst, at the workers' own pace", () => {
    // About 1,200 jobs in 4 seconds take one worker about 12.
    const { snapshots } = simulate(queued, traffic(300, 15, 4));
    const waitingAt = (second: number) => snapshots[second * 10]!.components.queue!.waiting;

    expect(waitingAt(8)).toBeCloseTo(waitingAt(6) - 200);
    expect(waitingAt(11)).toBeGreaterThan(0);
    expect(waitingAt(13)).toBe(0);
    expect(snapshots.every((now) => now.components.worker!.waiting === 0)).toBe(true);
  });

  it("shares its jobs between several workers, which finish them sooner", () => {
    const end = endOf(twoWorkers, traffic(300, 4));

    expect(end.components.queue!.waiting).toBeCloseTo(400);
    expect(end.passed[2]).toBeCloseTo(400);
    expect(end.passed[3]).toBeCloseTo(400);
    expect(end.jobSeconds).toBeCloseTo(2 + 0.2);
  });

  it("can be shared by several servers", () => {
    const shared = design(
      [balancer, server("a"), server("b"), queue(), worker()],
      ["clients", "balancer"],
      ["balancer", "a"],
      ["balancer", "b"],
      ["a", "queue"],
      ["b", "queue"],
      ["queue", "worker"],
    );
    expect(endOf(shared, traffic(300, 4)).components.queue!.waiting).toBeCloseTo(800);
  });

  it("shows how full it is, and drops jobs only when it has no room left", () => {
    expect(endOf(queued, traffic(300, 4)).components.queue).toMatchObject({ state: "busy", dropped: 0 });
    expect(endOf(queued, traffic(300, 4)).components.queue!.load).toBeCloseTo(0.8);

    const full = endOf(queued, traffic(300, 10));
    expect(full.components.queue).toMatchObject({ state: "failing", load: 1 });
    expect(full.failed).toBeCloseTo(1000);
    expect(full.errorRate).toBeCloseTo(2 / 3);
  });

  it("gives the same result whatever order the design is listed in", () => {
    const { components, connections } = twoWorkers;
    const reversed = { components: components.toReversed(), connections };
    expect(simulate(reversed, traffic(300, 10)).snapshots).toEqual(simulate(twoWorkers, traffic(300, 10)).snapshots);
  });
});

it("a target can limit how long the slowest job takes", () => {
  const judge = (atMost: number) =>
    score(simulate(queued, traffic(300, 15, 4)), {
      targets: [{ measure: "slowest-job-s", atMost }],
      budget: 100,
      starCosts: [50, 20],
    }).targets[0]!;

  expect(judge(9).measured).toBeCloseTo(8.4); // The rate still holds at second 4 itself.
  expect([judge(9).met, judge(8).met]).toEqual([true, false]);
});

describe("connecting queues and workers", () => {
  const all: Component[] = [
    balancer,
    server(),
    server("server-2"),
    queue(),
    queue("queue-2"),
    worker(),
    worker("worker-2"),
    { ...working, id: "database", kind: "database", name: "database" },
  ];
  const problem = (from: string, to: string, ...existing: [string, string][]) => connectionProblem(design(all, ...existing), { from, to });

  it("lets servers share a queue or a worker, and a queue use several workers", () => {
    expect(problem("server-2", "queue", ["server", "queue"])).toBeUndefined();
    expect(problem("server-2", "worker", ["server", "worker"])).toBeUndefined();
    expect(problem("queue", "worker-2", ["queue", "worker"])).toBeUndefined();
  });

  it.each<[string, string, [string, string][], string]>([
    ["clients", "queue", [], "Put a server between them"],
    ["balancer", "worker", [], "only sends requests to servers"],
    ["queue", "database", [], "only hands jobs to workers"],
    ["worker", "database", [], "finishes its jobs itself"],
    ["server", "queue-2", [["server", "queue"]], "one place"],
    ["server", "worker", [["server", "queue"]], "one place"],
    ["server", "queue", [["server", "database"]], "nothing else"],
    ["server", "database", [["server", "worker"]], "nothing else"],
    ["queue-2", "worker", [["queue", "worker"]], "not both"],
    ["queue", "worker", [["server", "worker"]], "not both"],
    ["server", "worker", [["queue", "worker"]], "not both"],
  ])("refuses %s to %s when connected as %j, and says why", (from, to, existing, reason) => {
    expect(problem(from, to, ...existing)).toContain(reason);
  });

  it("says what is missing", () => {
    expect(designProblem(design(all, ["clients", "server"], ["server", "queue"]))).toContain("to a worker");
    expect(designProblem(design(all, ["clients", "server"]))).toContain("to a queue or a worker");
  });
});
