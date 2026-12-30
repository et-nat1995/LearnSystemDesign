import type { Design, Traffic } from "../../../engine/simulate";
import type { Scene } from "../../../videos/script";
import { queue, worker } from "../../parts";
import { warmUp } from "../warm-up";

export type SceneId = "no queue" | "one worker" | "two workers" | "too much work";

/** Longer than the whole video, so that no scene outlasts its run. */
const seconds = 260;
/** Far more than one worker can finish, for about 6 seconds. */
const burst: Traffic = {
  seconds,
  rates: [
    { second: 10, requestsPerSecond: 50 },
    { second: 12, requestsPerSecond: 400 },
    { second: 18, requestsPerSecond: 400 },
    { second: 20, requestsPerSecond: 50 },
  ],
};

// In whole cells of a frame 40 wide and 22 tall, with the last 3 left clear for captions.
const positions = {
  clients: { column: 2, row: 7 },
  server: { column: 12, row: 7 },
  queue: { column: 22, row: 7 },
  worker: { column: 33, row: 7 },
};

/** The warm-up's design with a queue that hands its jobs to these workers. */
function withQueue(...workers: { id: string; name: string }[]): Design {
  return {
    components: [
      ...warmUp.design.components.filter((c) => c.kind !== "worker"),
      { ...queue, id: "queue" },
      ...workers.map((named) => ({ ...worker, ...named })),
    ],
    connections: [
      { from: "clients", to: "server" },
      { from: "server", to: "queue" },
      ...workers.map(({ id }) => ({ from: "queue", to: id })),
    ],
  };
}
const oneWorker = withQueue({ id: "worker", name: "Worker" });

export const scenes: Record<SceneId, Scene> = {
  "no queue": {
    design: warmUp.design,
    positions,
    // The warm-up's burst, slowed down to leave time to explain it.
    traffic: {
      seconds,
      rates: [
        { second: 20, requestsPerSecond: 50 },
        { second: 28, requestsPerSecond: 300 },
      ],
    },
  },
  "one worker": { design: oneWorker, positions, traffic: burst },
  "two workers": {
    design: withQueue({ id: "worker", name: "Worker" }, { id: "worker-2", name: "Worker 2" }),
    positions: { ...positions, worker: { column: 33, row: 2 }, "worker-2": { column: 33, row: 12 } },
    traffic: burst,
  },
  "too much work": {
    design: oneWorker,
    positions,
    traffic: { seconds, rates: [{ second: 0, requestsPerSecond: 200 }] },
  },
};
