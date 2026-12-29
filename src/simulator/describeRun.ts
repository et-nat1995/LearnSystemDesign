import { inSentence } from "../engine/rules";
import type { Design, LoadState, Snapshot } from "../engine/simulate";

const severity: LoadState[] = ["calm", "busy", "overloaded", "failing"];

/** Says what is happening during a run, led by the Component under most strain. */
export function describeMoment(design: Design, now: Snapshot): string {
  const state = (id: string) => now.components[id]!.state;
  const worst = highest(design, (id) => severity.indexOf(state(id)));
  const name = inSentence(worst.name);
  const messages: Record<LoadState, string> = {
    calm: "Every component is keeping up.",
    busy: `Traffic is getting close to what ${name} can handle.`,
    overloaded: `More requests have arrived than ${name} can handle, so a queue has built up and answers are slower.`,
    failing: `The queue for ${name} is full, so new requests are being dropped. Sharing the traffic would help.`,
  };
  return messages[state(worst.id)];
}

/** Sums up a finished run. */
export function describeEnd(design: Design, end: Snapshot): string {
  const failed = Math.round(end.failed);
  if (failed === 0) return "The run is over. No requests were dropped.";
  const name = inSentence(highest(design, (id) => end.components[id]!.dropped).name);
  return `The queue for ${name} filled up, so ${failed.toLocaleString("en")} requests were dropped. ${howToShare(design)}`;
}

/** Advice for a design whose servers can't keep up. */
export function howToShare({ components, connections }: Design): string {
  const idle = components.find((c) => c.kind === "server" && !connections.some((x) => x.to === c.id));
  if (idle) return `Nothing sends requests to ${inSentence(idle.name)}, so connect it to share the traffic.`;
  return "Try sharing the traffic between more servers.";
}

function highest({ components }: Design, score: (id: string) => number) {
  return components.reduce((a, b) => (score(b.id) > score(a.id) ? b : a));
}
