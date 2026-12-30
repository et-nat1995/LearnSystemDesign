import { describe, expect, it } from "vitest";
import { simulate, SNAPSHOTS_PER_SECOND } from "../../../engine/simulate";
import { database } from "../parts";
import { scenes, type SceneId } from "./scenes";
import { script } from "./script";

const at = (id: SceneId, second: number) => simulate(scenes[id].design, scenes[id].traffic).snapshots[Math.round(second * SNAPSHOTS_PER_SECOND)]!;
/** The moment a line begins, for lines that name one. */
const momentOf = (words: string) => script.flatMap((scene) => scene.lines).find((line) => line.text.includes(words))!.showing!;
const reachDatabase = (id: SceneId, second: number) => at(id, second).components.database!.load * database.capacity;
const hitRate = (id: SceneId, second: number) => at(id, second).components.cache!.hitRate!;

// If one of these fails, correct the script, then run `npm run video caching`.
describe("what the video says is what its runs show", () => {
  it("the database queues, then drops requests, while the servers keep up", () => {
    expect(database.capacity).toBe(600);
    expect(at("no cache", 3).components.database!.state).toBe("calm");

    const climbing = momentOf("traffic climbs");
    expect(at("no cache", climbing + 1).requestsPerSecond).toBeGreaterThan(at("no cache", climbing).requestsPerSecond);

    const behind = at("no cache", momentOf("The servers keep up"));
    expect(behind.components.database!.state).toBe("overloaded");
    expect(behind.failed).toBe(0);
    expect(behind.components.server!.waiting).toBe(0);

    const full = momentOf("Its queue fills up");
    expect(at("no cache", full - 2).failed).toBe(0);
    expect(at("no cache", full + 2).failed).toBeGreaterThan(0);
    expect(at("no cache", full + 10).components.server!.waiting).toBe(0);
  });

  it("the cache starts empty and fills up, until nine out of ten requests are hits", () => {
    expect(hitRate("ten seconds", 0)).toBe(0);
    expect(hitRate("ten seconds", 20)).toBeGreaterThan(0.7);

    const later = momentOf("nine out of ten");
    expect(at("ten seconds", later).requestsPerSecond).toBe(900);
    expect(hitRate("ten seconds", later)).toBeCloseTo(0.9, 2);
    expect(Math.round(reachDatabase("ten seconds", later) / 10)).toBe(9);
    expect(at("ten seconds", later)).toMatchObject({ failed: 0, components: { database: { state: "calm" } } });
    expect(at("ten seconds", later).responseTimeMs).toBeLessThan(at("no cache", 3).responseTimeMs);
  });

  it("a time to live of one second leaves fewer than half as hits, and the database busy", () => {
    expect(hitRate("one second", 20)).toBeLessThan(0.5);
    expect(at("one second", 20).components.database!.state).toBe("busy");
  });

  it("a time to live of one minute makes almost every request a hit", () => {
    expect(hitRate("one minute", 100)).toBeGreaterThan(0.97);
    expect(reachDatabase("one minute", 100)).toBeLessThan(20);
  });

  it("losing the cache makes the database drop requests again", () => {
    expect(reachDatabase("cache lost", 5)).toBeCloseTo(900);
    expect(at("cache lost", 10).components.database!.state).toBe("failing");
  });
});
