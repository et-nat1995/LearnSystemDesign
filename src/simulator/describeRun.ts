import type { Design, LoadState, Snapshot } from "../engine/simulate";
import type { PlaybackStatus } from "./usePlayback";

const severity: LoadState[] = ["calm", "busy", "overloaded", "failing"];

/** Says what is happening in a run, led by the Component under most strain. */
export function describeRun(design: Design, now: Snapshot | undefined, status: PlaybackStatus): string {
  if (!now) return "Traffic starts gently, then keeps climbing. Run it and watch what happens.";

  const strain = (id: string) => severity.indexOf(now.components[id]!.state);
  const worst = design.components.reduce((a, b) => (strain(b.id) > strain(a.id) ? b : a));
  const name = `the ${worst.name.toLowerCase()}`;

  if (status === "finished") {
    const failed = Math.round(now.failed);
    return failed > 0
      ? `The run is over. More traffic arrived than ${name} could handle, so ${failed.toLocaleString("en")} requests were dropped.`
      : "The run is over. Every request found room.";
  }
  const messages: Record<LoadState, string> = {
    calm: "Every component is keeping up.",
    busy: `Traffic is getting close to what ${name} can handle.`,
    overloaded: `More requests arrive than ${name} can handle, so a queue is building and answers are slowing down.`,
    failing: `The queue for ${name} is full, so new requests are being dropped.`,
  };
  return messages[now.components[worst.id]!.state];
}
