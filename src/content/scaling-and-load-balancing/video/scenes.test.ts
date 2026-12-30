import { describe, expect, it } from "vitest";
import { simulate, SNAPSHOTS_PER_SECOND } from "../../../engine/simulate";
import { scenes, type SceneId } from "./scenes";
import { script } from "./script";

const at = (id: SceneId, second: number) => simulate(scenes[id].design, scenes[id].traffic).snapshots[Math.round(second * SNAPSHOTS_PER_SECOND)]!;
/** The moment a line begins, for lines that name one. */
const momentOf = (words: string) => script.flatMap((scene) => scene.lines).find((line) => line.text.includes(words))!.showing!;

// If one of these fails, correct the script, then run `npm run video scaling-and-load-balancing`.
describe("what the video says is what its runs show", () => {
  it("one server keeps up, then queues, then drops requests while the database stays calm", () => {
    const calm = at("one server", 3);
    expect(calm.requestsPerSecond).toBe(200);
    expect(calm.components.server).toMatchObject({ state: "calm", waiting: 0 });

    const climbing = momentOf("starts to climb");
    expect(at("one server", climbing).requestsPerSecond).toBe(200);
    expect(at("one server", climbing + 1).requestsPerSecond).toBeGreaterThan(200);

    const passing = at("one server", momentOf("more than 500 requests"));
    expect(passing.requestsPerSecond).toBeGreaterThan(500);
    expect(passing.components.server!.state).toBe("overloaded");

    const full = momentOf("Once it's full");
    expect(at("one server", full - 1).failed).toBe(0);
    expect(at("one server", full + 2).failed).toBeGreaterThan(0);
    expect(at("one server", full + 25).components.database!.state).toBe("calm");
  });

  it("a bigger server copes with the traffic that broke the first one", () => {
    const { requestsPerSecond, failed, components } = at("bigger server", 20);
    expect(requestsPerSecond).toBe(800);
    expect(failed).toBe(0);
    expect(components.server!.waiting).toBe(0);
  });

  it("a second server that nothing leads to gets no requests", () => {
    const { components } = at("server left out", 8);
    expect(components.server!.state).toBe("failing");
    expect(components["server-2"]!.load).toBe(0);
  });

  it("a load balancer gives each server 400 of the 800 requests, and none are dropped", () => {
    const { requestsPerSecond, failed, components } = at("load balancer", 40);
    expect(requestsPerSecond).toBe(800);
    expect(failed).toBe(0);
    for (const id of ["server", "server-2"]) expect(components[id]!.load * 500).toBeCloseTo(400);
  });

  it("the server left behind drops requests again", () => {
    const { requestsPerSecond, components } = at("one server lost", 8);
    expect(requestsPerSecond).toBe(800);
    expect(components.server!.state).toBe("failing");
    expect(components["load-balancer"]!.state).toBe("calm");
  });
});
