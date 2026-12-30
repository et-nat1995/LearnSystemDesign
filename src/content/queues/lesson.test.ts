import { describe, expect, it } from "vitest";
import { simulate, type Design, type Snapshot, type Traffic } from "../../engine/simulate";
import { queue, worker } from "../parts";
import { warmUp } from "./warm-up";

/** The warm-up's design with a queue before its worker, and maybe more workers. */
function withQueue(workers: number): Design {
  const ids = Array.from({ length: workers }, (_, i) => `worker-${i + 1}`);
  return {
    components: [
      ...warmUp.design.components.filter((c) => c.kind !== "worker"),
      { ...queue, id: "queue" },
      ...ids.map((id) => ({ ...worker, id })),
    ],
    connections: [
      { from: "clients", to: "server" },
      { from: "server", to: "queue" },
      ...ids.map((id) => ({ from: "queue", to: id })),
    ],
  };
}

const highest = (snapshots: Snapshot[], value: (now: Snapshot) => number) => Math.max(...snapshots.map(value));
const waitingIn = (now: Snapshot) => now.components.queue!.waiting;

// If one of these fails, correct the numbers in lesson.tsx as well.
describe("the numbers the lesson quotes", () => {
  it("without a queue, the worker drops 858 of 3,800 requests, and clients wait almost 7 s", () => {
    const { snapshots, totalCost } = simulate(warmUp.design, warmUp.traffic);
    const end = snapshots.at(-1)!;

    expect(worker.capacity).toBe(150);
    expect(highest(snapshots, (now) => now.components.server!.load)).toBeCloseTo(0.8);
    expect(highest(snapshots, (now) => now.components.worker!.load)).toBeCloseTo(2.67, 2);
    expect(snapshots.find((now) => now.components.worker!.waiting > 0)!.second).toBeCloseTo(3.6);
    expect(snapshots.find((now) => now.failed > 0)!.second).toBeCloseTo(8.3);
    expect([Math.round(end.failed), Math.round(end.sent)]).toEqual([858, 3800]);
    expect(snapshots[0]!.responseTimeMs).toBe(240);
    expect(highest(snapshots, (now) => now.responseTimeMs)).toBeCloseTo(6907, 0);
    expect(totalCost).toBe(90);
  });

  it.each([
    { workers: 1, slowestJob: 12.6, mostWaiting: 1858, roomUsed: 0.19, emptyAt: 31.3 },
    { workers: 2, slowestJob: 2.4, mostWaiting: 658, roomUsed: 0.07, emptyAt: 14.9 },
    { workers: 3, slowestJob: 0.2, mostWaiting: 0, roomUsed: 0, emptyAt: 13 },
  ])("with a queue and $workers workers", ({ workers, slowestJob, mostWaiting, roomUsed, emptyAt }) => {
    const { snapshots } = simulate(withQueue(workers), { ...warmUp.traffic, seconds: 60 });

    expect(snapshots.at(-1)!.failed).toBe(0);
    expect(highest(snapshots, (now) => now.responseTimeMs)).toBe(45);
    expect(highest(snapshots, (now) => now.jobSeconds)).toBeCloseTo(slowestJob, 1);
    expect(Math.round(highest(snapshots, waitingIn))).toBe(mostWaiting);
    expect(highest(snapshots, (now) => now.components.queue!.load)).toBeCloseTo(roomUsed, 2);
    // The burst is over at 13 seconds.
    expect(snapshots.find((now) => now.second >= 13 && waitingIn(now) === 0)!.second).toBeCloseTo(emptyAt);
  });

  it("a queue costs 30, less than two more workers", () => {
    expect(simulate(withQueue(1), warmUp.traffic).totalCost).toBe(120);
    expect(queue.cost).toBe(30);
    expect(2 * worker.cost).toBeGreaterThan(queue.cost);
  });

  it("at a steady 200 a second, the queue only grows, until it's full", () => {
    const steady: Traffic = { seconds: 210, rates: [{ second: 0, requestsPerSecond: 200 }] };
    const { snapshots } = simulate(withQueue(1), steady);
    const afterAMinute = snapshots[599]!;

    expect(waitingIn(afterAMinute)).toBeCloseTo(3000);
    expect(afterAMinute.jobSeconds).toBeCloseTo(20.2);
    expect(snapshots.find((now) => now.failed > 0)!.second).toBeCloseTo(200);
    expect(highest(snapshots, (now) => now.responseTimeMs)).toBe(45);
  });
});
