import type { RunResult } from "./simulate";

/** A condition a run must meet. */
export interface Target {
  /**
   * `slowest-response-ms` is the response time at the slowest moment of a run.
   * `error-rate` is the share of all requests that were dropped, from 0 to 1.
   * `stalest-answer-s` is the oldest an answer from a cache can be, in seconds.
   * `slowest-job-s` is the longest that any job takes, once a server has handed it over, in seconds.
   */
  measure: "slowest-response-ms" | "error-rate" | "stalest-answer-s" | "slowest-job-s";
  atMost: number;
}

export interface Challenge {
  targets: Target[];
  /** The highest total cost that can beat the Challenge. */
  budget: number;
  /** The highest total cost that earns the second Star, then the third. */
  starCosts: [second: number, third: number];
}

export type StarCount = 0 | 1 | 2 | 3;

export interface TargetResult {
  target: Target;
  measured: number;
  met: boolean;
}

export interface Score {
  /** In the Challenge's order. */
  targets: TargetResult[];
  totalCost: number;
  withinBudget: boolean;
  /** None unless every Target is met within the Budget. */
  stars: StarCount;
}

/** Judges a complete run against a Challenge. */
export function score(run: RunResult, { targets, budget, starCosts }: Challenge): Score {
  const { totalCost } = run;
  const results = targets.map((target): TargetResult => {
    const measured = measure(run, target);
    return { target, measured, met: measured <= target.atMost };
  });
  const withinBudget = totalCost <= budget;
  const beaten = withinBudget && results.every((result) => result.met);
  const stars = beaten ? 1 + starCosts.filter((cost) => totalCost <= cost).length : 0;
  return { targets: results, totalCost, withinBudget, stars: stars as StarCount };
}

function measure({ snapshots, stalestAnswerSeconds }: RunResult, target: Target): number {
  switch (target.measure) {
    case "slowest-response-ms":
      return Math.max(0, ...snapshots.map((now) => now.responseTimeMs));
    case "error-rate": {
      const end = snapshots.at(-1);
      return end && end.sent > 0 ? end.failed / end.sent : 0;
    }
    case "stalest-answer-s":
      return stalestAnswerSeconds;
    case "slowest-job-s":
      return Math.max(0, ...snapshots.map((now) => now.jobSeconds));
  }
}
