import type { Challenge, Score, StarCount, Target, TargetResult } from "../engine/challenge";
import type { Design, RunResult, Traffic } from "../engine/simulate";
import { describeEnd, describeSlowest } from "./describeRun";
import { dollars, percent, seconds, whole } from "./format";

export function describeTarget({ measure, atMost }: Target): string {
  switch (measure) {
    case "slowest-response-ms":
      return `Response time stays at ${whole(atMost)} ms or less`;
    case "error-rate":
      return `No more than ${percent(atMost)} of requests are dropped`;
    case "stalest-answer-s":
      return `Answers are never more than ${seconds(atMost)} old`;
    case "slowest-job-s":
      return `Every job is finished within ${seconds(atMost)}`;
  }
}

/** Rounds up, so that a near miss never looks like it met the Target. Ignores floating-point noise, and never gives "-0". */
const roundUp = (value: number) => Math.max(0, Math.ceil(value - 1e-6));

/** The measured value beside its Target. */
export function describeMeasured({ target, measured }: TargetResult): string {
  switch (target.measure) {
    case "slowest-response-ms":
      return `${whole(roundUp(measured))} ms at the slowest`;
    case "error-rate":
      return `${percent(roundUp(measured * 1000) / 1000)} dropped`;
    case "stalest-answer-s":
      return measured === 0 ? "always up to date" : `up to ${seconds(measured)} old`;
    case "slowest-job-s":
      return `${seconds(roundUp(measured))} at the slowest`;
  }
}

/** Sums up traffic that starts low, reaches one peak and may then settle. */
export function describeTraffic({ rates }: Traffic): string {
  const start = rates[0]!;
  const end = rates.at(-1)!;
  const peak = rates.reduce((a, b) => (b.requestsPerSecond > a.requestsPerSecond ? b : a));
  const settles = peak === end ? "" : `, then settles at ${whole(end.requestsPerSecond)} by ${end.second} seconds`;
  return `Starts at ${whole(start.requestsPerSecond)} requests per second, peaks at ${whole(peak.requestsPerSecond)} after ${peak.second} seconds${settles}.`;
}

const describeStars = (count: number) => `${count} ${count === 1 ? "star" : "stars"}`;

/** Sums up a finished run of a Challenge, and what to aim for next. */
export function describeScore(
  design: Design,
  { snapshots }: RunResult,
  { stars, targets, totalCost }: Score,
  { budget, starCosts }: Challenge,
  bestStars: StarCount,
): string {
  if (stars > 0) {
    const best = Math.max(stars, bestStars);
    const nextCost = starCosts[best - 1];
    return [
      `Challenge beaten with ${describeStars(stars)}.`,
      best > stars && `Your best is still ${describeStars(best)}.`,
      nextCost !== undefined && `For ${describeStars(best + 1)}, meet every target at ${dollars(nextCost)} or less.`,
    ]
      .filter(Boolean)
      .join(" ");
  }

  const over = totalCost - budget;
  if (targets.every((result) => result.met)) {
    return `This design meets every target, but it is ${dollars(over)} over budget. Try using fewer components.`;
  }
  const end = snapshots.at(-1)!;
  let reason = describeSlowest(design, snapshots);
  if (Math.round(end.failed) > 0) reason = describeEnd(design, end);
  // When only one Target is missed, advice about the others would help nothing.
  const missed = targets.filter((result) => !result.met).map((result) => result.target.measure);
  if (missed.every((measure) => measure === "stalest-answer-s")) {
    reason = "This design keeps up, but its answers can be too old. Try a shorter time to live.";
  }
  if (missed.every((measure) => measure === "slowest-job-s")) {
    reason = "Every client gets a quick answer, but some jobs wait too long. More workers would finish them sooner.";
  }
  return over > 0 ? `${reason} This design is also ${dollars(over)} over budget.` : reason;
}
