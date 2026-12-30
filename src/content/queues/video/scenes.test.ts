import { describe, expect, it } from "vitest";
import { simulate, SNAPSHOTS_PER_SECOND } from "../../../engine/simulate";
import { worker } from "../../parts";
import { scenes, type SceneId } from "./scenes";
import { script } from "./script";

const runOf = (id: SceneId) => simulate(scenes[id].design, scenes[id].traffic).snapshots;
const at = (id: SceneId, second: number) => runOf(id)[Math.round(second * SNAPSHOTS_PER_SECOND)]!;
/** The moment a line begins, for lines that name one. */
const momentOf = (words: string) => script.flatMap((scene) => scene.lines).find((line) => line.text.includes(words))!.showing!;
const waiting = (id: SceneId, second: number) => at(id, second).components.queue!.waiting;
const slowestJob = (id: SceneId) => Math.max(...runOf(id).map((now) => now.jobSeconds));

// If one of these fails, correct the script, then run `npm run video queues`.
describe("what the video says is what its runs show", () => {
  it("without a queue, clients wait for the worker, which then drops jobs", () => {
    expect(worker.capacity).toBe(150);
    const burst = momentOf("a burst arrives");
    expect(at("no queue", burst + 3).requestsPerSecond).toBeGreaterThan(at("no queue", burst).requestsPerSecond);

    const behind = at("no queue", momentOf("The rest have to wait"));
    expect(behind.components.worker!.waiting).toBeGreaterThan(100);
    expect(behind.responseTimeMs).toBeGreaterThan(1000);
    expect(behind.failed).toBe(0);
    expect(at("no queue", momentOf("no more room")).failed).toBeGreaterThan(0);
  });

  it("with a queue, one worker catches up after the burst, and no client waits", () => {
    const burst = momentOf("another burst");
    expect(at("one worker", burst + 1).requestsPerSecond).toBeGreaterThan(at("one worker", burst).requestsPerSecond);
    expect(waiting("one worker", momentOf("pile up") + 3)).toBeGreaterThan(waiting("one worker", momentOf("pile up")));

    const over = momentOf("When the burst is over");
    expect(at("one worker", over).requestsPerSecond).toBe(50);
    expect(waiting("one worker", over + 5)).toBeLessThan(waiting("one worker", over));

    const caughtUp = at("one worker", momentOf("Nothing was dropped"));
    expect(caughtUp).toMatchObject({ failed: 0, responseTimeMs: 45, components: { queue: { waiting: 0 } } });
    expect(runOf("one worker").every((now) => now.components.worker!.load <= 1 && now.responseTimeMs === 45)).toBe(true);
  });

  it("the slowest job takes about 13 s with one worker, and less than 3 with two", () => {
    expect(Math.round(slowestJob("one worker"))).toBe(13);
    expect(slowestJob("two workers")).toBeLessThan(3);
    expect(at("two workers", momentOf("less than three seconds")).jobSeconds).toBeGreaterThan(2);
  });

  it("too much work fills the queue, while clients still get quick answers", () => {
    const fine = momentOf("everything looks fine");
    expect(at("too much work", fine)).toMatchObject({ requestsPerSecond: 200, responseTimeMs: 45, failed: 0 });
    expect(at("too much work", momentOf("Each new job waits longer")).jobSeconds).toBeGreaterThan(at("too much work", fine).jobSeconds);
    expect(at("too much work", momentOf("the queue is full too")).components.queue).toMatchObject({ state: "failing" });
  });
});
