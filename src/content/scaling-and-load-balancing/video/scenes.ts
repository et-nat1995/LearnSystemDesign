import type { Component, Design, Traffic } from "../../../engine/simulate";
import type { Layout } from "../../../simulator/layout";
import { database, loadBalancer, server } from "../../parts";
import { warmUp } from "../warm-up";

/** A design to show in the video, and the traffic sent through it. */
export interface Scene extends Layout {
  traffic: Traffic;
}

export type SceneId = "one server" | "bigger server" | "server left out" | "load balancer" | "one server lost";

/** Longer than the whole video, so that no scene outlasts its run. */
const seconds = 180;
/** The most the warm-up's traffic reaches. */
const fullTraffic: Traffic = { seconds, rates: [{ second: 0, requestsPerSecond: 800 }] };

// In whole cells of a frame 40 wide and 22 tall, with the last 3 left clear for captions.
const left = { column: 3, row: 7 };
const right = { column: 33, row: 7 };
const middle = { column: 18, row: 7 };
const beforeServers = { column: 13, row: 7 };
const upperServer = { column: 23, row: 2 };
const lowerServer = { column: 23, row: 12 };

const clients: Component = { id: "clients", kind: "client", name: "Clients" };
const balancer: Component = { ...loadBalancer, id: "load-balancer" };
const firstServer: Component = { ...server, id: "server" };
const secondServer: Component = { ...server, id: "server-2", name: "Server 2" };
const data: Component = { ...database, id: "database" };

/** Components with a connection between each pair of ids. */
const design = (components: Component[], pairs: [string, string][]): Design => ({
  components,
  connections: pairs.map(([from, to]) => ({ from, to })),
});

export const scenes: Record<SceneId, Scene> = {
  "one server": {
    design: warmUp.design,
    positions: { clients: left, server: middle, database: right },
    // The warm-up's climb, slowed down to leave time to explain it.
    traffic: {
      seconds,
      rates: [
        { second: 25, requestsPerSecond: 200 },
        { second: 30, requestsPerSecond: 500 },
        { second: 60, requestsPerSecond: 800 },
      ],
    },
  },
  "bigger server": {
    design: design(
      [clients, { ...server, id: "server", name: "Bigger server", capacity: 2 * server.capacity }, data],
      [["clients", "server"], ["server", "database"]],
    ),
    positions: { clients: left, server: middle, database: right },
    traffic: fullTraffic,
  },
  "server left out": {
    design: design([clients, firstServer, secondServer, data], [["clients", "server"], ["server", "database"], ["server-2", "database"]]),
    positions: { clients: left, server: upperServer, "server-2": lowerServer, database: right },
    traffic: fullTraffic,
  },
  "load balancer": {
    design: design(
      [clients, balancer, firstServer, secondServer, data],
      [
        ["clients", "load-balancer"],
        ["load-balancer", "server"],
        ["load-balancer", "server-2"],
        ["server", "database"],
        ["server-2", "database"],
      ],
    ),
    positions: { clients: left, "load-balancer": beforeServers, server: upperServer, "server-2": lowerServer, database: right },
    traffic: fullTraffic,
  },
  "one server lost": {
    design: design([clients, balancer, firstServer, data], [["clients", "load-balancer"], ["load-balancer", "server"], ["server", "database"]]),
    positions: { clients: left, "load-balancer": beforeServers, server: upperServer, database: right },
    traffic: fullTraffic,
  },
};
