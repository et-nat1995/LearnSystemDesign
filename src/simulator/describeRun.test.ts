import { describe, expect, it } from "vitest";
import { cache, database, queue, server, worker } from "../content/parts";
import { simulate, type Component, type Connection, type Design } from "../engine/simulate";
import { describeEnd, describeMoment, describeSlowest } from "./describeRun";

const components: Component[] = [
  { id: "clients", kind: "client", name: "Clients" },
  { ...server, id: "server" },
  { ...server, id: "server-2", name: "Server 2" },
  { ...database, id: "database" },
];
const connections: Connection[] = [
  { from: "clients", to: "server" },
  { from: "server", to: "database" },
];

function endOf(design: Design) {
  const { snapshots } = simulate(design, { seconds: 10, rates: [{ second: 0, requestsPerSecond: 1000 }] });
  return describeEnd(design, snapshots.at(-1)!);
}

it("a failed run names a server that gets no requests", () => {
  expect(endOf({ components, connections })).toContain("Nothing sends requests to server 2, so connect it");
});

it("a failed run with every server in use suggests more of them", () => {
  const used = components.filter((c) => c.id !== "server-2");
  expect(endOf({ components: used, connections })).toContain("between more servers");
});

describe("a run whose database can't keep up", () => {
  const small = { ...database, id: "database", capacity: 100 };
  const design = (cacheUsed?: boolean): Design => ({
    components: [
      { id: "clients", kind: "client", name: "Clients" },
      { ...server, id: "server" },
      small,
      ...(cacheUsed === undefined ? [] : [{ ...cache, id: "cache" }]),
    ],
    connections: [...connections, ...(cacheUsed ? [{ from: "server", to: "cache" }] : [])],
  });
  const run = (of: Design, seconds: number) =>
    simulate(of, { seconds, rates: [{ second: 0, requestsPerSecond: 400 }] }).snapshots;

  it.each([
    ["has no cache", undefined, "A cache could answer repeat requests"],
    ["has a cache that isn't used", false, "Connect the server to the cache"],
    ["already uses a cache", true, "a longer time to live"],
  ])("suggests what to do when the design %s", (_, cacheUsed, advice) => {
    expect(describeEnd(design(cacheUsed), run(design(cacheUsed), 10).at(-1)!)).toContain(advice);
    expect(describeSlowest(design(cacheUsed), run(design(cacheUsed), 2))).toContain(advice);
  });
});

describe("a burst of jobs", () => {
  const end = (withQueue: boolean, queueLimit = queue.queueLimit) => {
    const design: Design = {
      components: [
        { id: "clients", kind: "client", name: "Clients" },
        { ...server, id: "server" },
        { ...worker, id: "worker" },
        ...(withQueue ? [{ ...queue, id: "queue", queueLimit }] : []),
      ],
      connections: [
        { from: "clients", to: "server" },
        ...(withQueue
          ? [{ from: "server", to: "queue" }, { from: "queue", to: "worker" }]
          : [{ from: "server", to: "worker" }]),
      ],
    };
    const { snapshots } = simulate(design, { seconds: 10, rates: [{ second: 0, requestsPerSecond: 350 }] });
    return { design, now: snapshots.at(-1)! };
  };

  it("suggests a queue when a worker drops them", () => {
    const { design, now } = end(false);
    expect(describeMoment(design, now)).toContain("The waiting line for the worker is full");
    expect(describeEnd(design, now)).toContain("A queue between the server and the worker");
  });

  it("says how many are waiting in a queue, and how long a new one takes", () => {
    const { design, now } = end(true);
    expect(describeMoment(design, now)).toBe("2,000 jobs are waiting for a worker. A new one would be finished in about 14 seconds.");
    expect(describeEnd(design, now)).toBe("The run is over. No requests were dropped. 2,000 jobs are still waiting in the queue.");
  });

  it("suggests more workers when a queue is full", () => {
    const { design, now } = end(true, 1000);
    expect(describeMoment(design, now)).toContain("The queue is full");
    expect(describeEnd(design, now)).toMatch(/^The queue filled up.*More workers/);
  });
});
