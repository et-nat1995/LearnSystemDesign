import type { Design, Traffic } from "../../../engine/simulate";
import type { Scene } from "../../../videos/script";
import { cache } from "../parts";
import { warmUp } from "../warm-up";

export type SceneId = "no cache" | "ten seconds" | "one second" | "one minute" | "cache lost";

/** Longer than the whole video, so that no scene outlasts its run. */
const seconds = 180;
const { differentAnswers } = warmUp.traffic;
/** The most the warm-up's traffic reaches. */
const fullTraffic: Traffic = { seconds, rates: [{ second: 0, requestsPerSecond: 900 }], differentAnswers };

// In whole cells of a frame 40 wide and 22 tall, with the last 3 left clear for captions.
const positions = {
  clients: { column: 2, row: 7 },
  "load-balancer": { column: 11, row: 7 },
  server: { column: 21, row: 2 },
  "server-2": { column: 21, row: 12 },
  cache: { column: 33, row: 2 },
  database: { column: 33, row: 12 },
};

/** The warm-up's design with a cache that both servers use. */
const withCache = (timeToLive: number): Design => ({
  components: [...warmUp.design.components, { ...cache, id: "cache", timeToLive }],
  connections: [...warmUp.design.connections, { from: "server", to: "cache" }, { from: "server-2", to: "cache" }],
});

export const scenes: Record<SceneId, Scene> = {
  "no cache": {
    design: warmUp.design,
    positions,
    // The warm-up's climb, slowed down to leave time to explain it.
    traffic: {
      seconds,
      rates: [
        { second: 20, requestsPerSecond: 300 },
        { second: 25, requestsPerSecond: 600 },
        { second: 45, requestsPerSecond: 900 },
      ],
      differentAnswers,
    },
  },
  "ten seconds": {
    design: withCache(10),
    positions,
    // Gentle enough at first for the database to cope while the cache is empty.
    traffic: {
      seconds,
      rates: [
        { second: 0, requestsPerSecond: 300 },
        { second: 20, requestsPerSecond: 300 },
        { second: 30, requestsPerSecond: 900 },
      ],
      differentAnswers,
    },
  },
  "one second": { design: withCache(1), positions, traffic: fullTraffic },
  "one minute": { design: withCache(60), positions, traffic: fullTraffic },
  "cache lost": {
    // The servers go straight to the database again, and what is left of the cache stands idle.
    design: { ...withCache(10), connections: warmUp.design.connections },
    positions,
    traffic: fullTraffic,
  },
};
