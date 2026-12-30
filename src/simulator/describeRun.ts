import { cacheRoutes, inSentence } from "../engine/rules";
import type { Component, Design, LoadState, Snapshot } from "../engine/simulate";
import { seconds, whole } from "./format";

const severity: LoadState[] = ["calm", "busy", "overloaded", "failing"];

/** Says what is happening during a run, led by the Component under most strain. */
export function describeMoment(design: Design, now: Snapshot): string {
  const state = (id: string) => now.components[id]!.state;
  const worst = highest(design, (id) => severity.indexOf(state(id)));
  const name = inSentence(worst.name);
  const queued = jobsQueued(design, now);
  if (queued > 0 && severity.indexOf(state(worst.id)) < severity.indexOf("overloaded")) {
    return `${jobs(queued)} waiting for a worker. A new one would be finished in about ${seconds(Math.ceil(now.jobSeconds))}.`;
  }
  const messages: Record<LoadState, string> = {
    calm: "Every component is keeping up.",
    busy: `Traffic is getting close to what ${name} can handle.`,
    overloaded: `More requests have arrived than ${name} can handle, so a waiting line has built up and answers are slower.`,
    failing: `${lineOf(worst)} is full, so new requests are being dropped. ${relief[worst.kind] ?? "Sharing the traffic would help."}`,
  };
  return messages[state(worst.id)];
}

const relief: Partial<Record<Component["kind"], string>> = {
  database: "Fewer requests need to reach it.",
  worker: "Its jobs need somewhere to wait.",
  queue: "More workers would empty it faster.",
};

/** What fills up at a Component. For a queue, that's the queue itself. */
const lineOf = ({ kind, name }: Component) => (kind === "queue" ? "The queue" : `The waiting line for ${inSentence(name)}`);

const jobsQueued = ({ components }: Design, now: Snapshot) =>
  Math.round(components.reduce((sum, c) => sum + (c.kind === "queue" ? now.components[c.id]!.waiting : 0), 0));
const jobs = (count: number) => (count === 1 ? "1 job is" : `${whole(count)} jobs are`);

/** Sums up a finished run. */
export function describeEnd(design: Design, end: Snapshot): string {
  const failed = Math.round(end.failed);
  const queued = jobsQueued(design, end);
  const unfinished = queued > 0 ? ` ${jobs(queued)} still waiting in the queue.` : "";
  if (failed === 0) return `The run is over. No requests were dropped.${unfinished}`;
  const worst = highest(design, (id) => end.components[id]!.dropped);
  return `${lineOf(worst)} filled up, so ${failed.toLocaleString("en")} requests were dropped. ${advise(design, worst)}`;
}

/** Sums up a run that answered every request, but too slowly. */
export function describeSlowest(design: Design, snapshots: Snapshot[]): string {
  const slowest = snapshots.reduce((a, b) => (b.responseTimeMs > a.responseTimeMs ? b : a));
  const worst = highest(design, (id) => slowest.components[id]!.load);
  return `No requests were dropped, but they waited too long for an answer. ${advise(design, worst)}`;
}

/** How to help the Component that can't keep up. */
function advise(design: Design, { kind }: Component): string {
  if (kind === "database") return howToRelieve(design);
  if (kind === "queue") return "More workers would empty it faster.";
  if (kind === "worker") return "A queue between the server and the worker could hold jobs until the worker is free.";
  return howToShare(design);
}

function howToRelieve(design: Design): string {
  const { components, connections } = design;
  const cache = components.find((c) => c.kind === "cache");
  if (!cache) return "A cache could answer repeat requests before they reach the database.";
  const cached = cacheRoutes(design).map(({ toCache }) => toCache.from);
  const without = components.find((c) => c.kind === "server" && !cached.includes(c.id) && connections.some((x) => x.to === c.id));
  if (without) return `Connect ${inSentence(without.name)} to ${inSentence(cache.name)}, so that fewer requests reach the database.`;
  return "Try a longer time to live, so that the cache answers more of them.";
}

function howToShare({ components, connections }: Design): string {
  const idle = components.find((c) => c.kind === "server" && !connections.some((x) => x.to === c.id));
  if (idle) return `Nothing sends requests to ${inSentence(idle.name)}, so connect it to share the traffic.`;
  return "Try sharing the traffic between more servers.";
}

function highest({ components }: Design, score: (id: string) => number) {
  return components.reduce((a, b) => (score(b.id) > score(a.id) ? b : a));
}
