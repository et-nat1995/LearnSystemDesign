import { describe, expect, it } from "vitest";
import { simulate, type Design, type Traffic } from "./simulate";

// One server handling 100 requests per second, with room for 200 to wait.
const design: Design = {
  components: [
    { id: "clients", kind: "client", name: "Clients" },
    { id: "server", kind: "server", name: "Server", capacity: 100, delayMs: 40, cost: 50, queueLimit: 200 },
    { id: "database", kind: "database", name: "Database", capacity: 1000, delayMs: 10, cost: 90, queueLimit: 500 },
  ],
  connections: [
    { from: "clients", to: "server" },
    { from: "server", to: "database" },
  ],
};

const steady = (requestsPerSecond: number, seconds = 10): Traffic => ({
  seconds,
  rates: [{ second: 0, requestsPerSecond }],
});

describe("a server under its capacity", () => {
  it("answers every request without any waiting", () => {
    const end = simulate(design, steady(60)).snapshots.at(-1)!;

    expect(end.errorRate).toBe(0);
    expect(end.responseTimeMs).toBe(50);
    expect(end.components.server).toMatchObject({ state: "calm", waiting: 0, load: 0.6 });
  });
});

describe("a server over its capacity", () => {
  it("builds a queue, so response time grows before anything fails", () => {
    // 50 more arrive each second than it can finish, so 100 wait after 2 seconds.
    const end = simulate(design, steady(150, 2)).snapshots.at(-1)!;

    expect(end.components.server).toMatchObject({ state: "overloaded", waiting: 100, load: 1.5 });
    expect(end.responseTimeMs).toBe(1050);
    expect(end.errorRate).toBe(0);
  });

  it("drops the requests it has no room for once the queue is full", () => {
    // The queue of 200 fills after 4 seconds. From then on, 50 in every 150 are dropped.
    const end = simulate(design, steady(150)).snapshots.at(-1)!;

    expect(end.components.server).toMatchObject({ state: "failing", waiting: 200, dropped: 300 });
    expect(end.errorRate).toBeCloseTo(1 / 3);
    expect(end.failed).toBe(300);
    expect(end.sent).toBe(1500);
  });

  it("passes on only what it finishes, so the database stays calm", () => {
    const end = simulate(design, steady(150)).snapshots.at(-1)!;

    expect(end.components.database).toMatchObject({ state: "calm", load: 0.1, dropped: 0 });
    // Finished requests travel on: 100 per second for 10 seconds.
    expect(end.passed).toEqual([1500, 1000]);
  });
});

describe("servers behind a load balancer", () => {
  const server = { kind: "server", capacity: 100, delayMs: 40, cost: 50, queueLimit: 200 } as const;
  const balanced: Design = {
    components: [
      ...design.components,
      { ...server, id: "server-2", name: "Server 2" },
      { id: "balancer", kind: "load-balancer", name: "Load balancer", capacity: 1000, delayMs: 5, cost: 30, queueLimit: 100 },
    ],
    connections: [
      { from: "clients", to: "balancer" },
      { from: "balancer", to: "server" },
      { from: "balancer", to: "server-2" },
      { from: "server", to: "database" },
      { from: "server-2", to: "database" },
    ],
  };

  it("cope with traffic that makes one server drop requests", () => {
    expect(simulate(design, steady(150)).snapshots.at(-1)!.failed).toBe(300);

    const { snapshots, totalCost } = simulate(balanced, steady(150));
    const end = snapshots.at(-1)!;
    expect(end.failed).toBe(0);
    expect(end.responseTimeMs).toBe(55);
    expect(end.components.server).toMatchObject({ state: "busy", load: 0.75 });
    expect(end.components["server-2"]).toMatchObject({ state: "busy", load: 0.75 });
    expect(end.components.database).toMatchObject({ load: 0.15 });
    expect(totalCost).toBe(220);
  });

  it("leave a server that isn't connected idle, but still paid for", () => {
    const spare: Design = { ...balanced, components: [...balanced.components, { ...server, id: "spare", name: "Spare" }] };
    const { snapshots, totalCost } = simulate(spare, steady(150));

    expect(snapshots.at(-1)!.components.spare).toMatchObject({ state: "calm", load: 0 });
    expect(snapshots.at(-1)!.failed).toBe(0);
    expect(totalCost).toBe(270);
  });
});

describe("load states", () => {
  it.each([
    [70, "calm"],
    [71, "busy"],
    [100, "busy"],
    [101, "overloaded"],
  ])("a server with capacity for 100 that gets %i is %s", (rate, state) => {
    expect(simulate(design, steady(rate, 1)).snapshots.at(-1)!.components.server!.state).toBe(state);
  });
});

describe("a server catching up after a burst", () => {
  it("stays overloaded until its queue is empty", () => {
    // 100 are waiting after 2 seconds. At 50 per second it clears 50 more than arrive.
    const burst: Traffic = {
      seconds: 6,
      rates: [
        { second: 0, requestsPerSecond: 150 },
        { second: 1.9, requestsPerSecond: 150 },
        { second: 2, requestsPerSecond: 50 },
      ],
    };
    const { snapshots } = simulate(design, burst);
    const serverAt = (second: number) => snapshots.find((s) => s.second === second)!.components.server!;

    expect(serverAt(3).waiting).toBeGreaterThan(0);
    expect(serverAt(3).state).toBe("overloaded");
    expect(serverAt(5)).toMatchObject({ state: "calm", waiting: 0 });
  });
});

describe("a run", () => {
  it("adds up the cost of every component", () => {
    expect(simulate(design, steady(60)).totalCost).toBe(140);
  });

  it("follows traffic that rises and then holds", () => {
    const rising: Traffic = {
      seconds: 6,
      rates: [
        { second: 0, requestsPerSecond: 20 },
        { second: 4, requestsPerSecond: 60 },
      ],
    };
    const at = (second: number) => simulate(design, rising).snapshots.find((s) => s.second === second)!;

    expect(at(0).requestsPerSecond).toBe(20);
    expect(at(2).requestsPerSecond).toBe(40);
    expect(at(5).requestsPerSecond).toBe(60);
  });

  it("gives identical results every time", () => {
    expect(simulate(design, steady(150))).toEqual(simulate(design, steady(150)));
  });

  it("doesn't depend on the order components are listed in", () => {
    const reversed = { ...design, components: design.components.toReversed() };

    expect(simulate(reversed, steady(150)).snapshots).toEqual(simulate(design, steady(150)).snapshots);
  });

  it("refuses a design whose requests can't all be answered", () => {
    expect(() => simulate({ ...design, connections: [] }, steady(60))).toThrow("Connect the clients");
  });

  it("refuses a design whose connections form a loop", () => {
    const loop = { ...design, connections: [...design.connections, { from: "database", to: "server" }] };

    expect(() => simulate(loop, steady(60))).toThrow("loop");
  });
});
