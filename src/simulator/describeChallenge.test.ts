import { describe, expect, it } from "vitest";
import { cache, database, queue, server, worker } from "../content/parts";
import { score, type Challenge } from "../engine/challenge";
import { simulate, type Design } from "../engine/simulate";
import { describeMeasured, describeScore, describeTarget } from "./describeChallenge";

describe("a target that is met exactly", () => {
  it("never reads as minus nothing", () => {
    const target = { measure: "error-rate", atMost: 0.01 } as const;
    expect(describeMeasured({ target, measured: 0, met: true })).toBe("0% dropped");
  });
});

describe("a target for the age of answers", () => {
  const target = { measure: "stalest-answer-s", atMost: 1 } as const;

  it("is described in seconds", () => {
    expect(describeTarget(target)).toBe("Answers are never more than 1 second old");
    expect(describeMeasured({ target, measured: 30, met: false })).toBe("up to 30 seconds old");
    expect(describeMeasured({ target, measured: 0, met: true })).toBe("always up to date");
  });

  it("gives its own advice when it is the only one missed", () => {
    const design: Design = {
      components: [
        { id: "clients", kind: "client", name: "Clients" },
        { ...server, id: "server" },
        { ...cache, id: "cache" },
        { ...database, id: "database" },
      ],
      connections: [
        { from: "clients", to: "server" },
        { from: "server", to: "cache" },
        { from: "server", to: "database" },
      ],
    };
    const rules: Challenge = { targets: [{ measure: "slowest-response-ms", atMost: 400 }, target], budget: 500, starCosts: [400, 300] };
    const run = simulate(design, { seconds: 5, rates: [{ second: 0, requestsPerSecond: 100 }], differentAnswers: 100 });

    expect(describeScore(design, run, score(run, rules), rules, 0)).toContain("Try a shorter time to live");
  });
});

describe("a target for how long jobs take", () => {
  const target = { measure: "slowest-job-s", atMost: 10 } as const;

  it("is described in whole seconds, rounded up", () => {
    expect(describeTarget(target)).toBe("Every job is finished within 10 seconds");
    expect(describeMeasured({ target, measured: 9.2, met: true })).toBe("10 seconds at the slowest");
  });

  it("suggests more workers when it is the only one missed", () => {
    const design: Design = {
      components: [
        { id: "clients", kind: "client", name: "Clients" },
        { ...server, id: "server" },
        { ...queue, id: "queue" },
        { ...worker, id: "worker" },
      ],
      connections: [
        { from: "clients", to: "server" },
        { from: "server", to: "queue" },
        { from: "queue", to: "worker" },
      ],
    };
    const rules: Challenge = { targets: [{ measure: "slowest-response-ms", atMost: 400 }, target], budget: 500, starCosts: [400, 300] };
    const run = simulate(design, { seconds: 20, rates: [{ second: 0, requestsPerSecond: 400 }] });

    expect(describeScore(design, run, score(run, rules), rules, 0)).toContain("More workers would finish them sooner");
  });
});
