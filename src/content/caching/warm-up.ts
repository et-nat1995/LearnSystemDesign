import type { Scenario } from "../../simulator/scenario";
import { cache, database, loadBalancer, server } from "./parts";

/** The servers cope with the traffic, but the database they share can't. */
export const warmUp: Scenario = {
  title: "Two servers, one slow database",
  intro: "The servers have room to spare this time. Run the traffic and watch the database, then change the design so it copes.",
  design: {
    components: [
      { id: "clients", kind: "client", name: "Clients" },
      { ...loadBalancer, id: "load-balancer" },
      { ...server, id: "server" },
      { ...server, id: "server-2", name: "Server 2" },
      { ...database, id: "database" },
    ],
    connections: [
      { from: "clients", to: "load-balancer" },
      { from: "load-balancer", to: "server" },
      { from: "load-balancer", to: "server-2" },
      { from: "server", to: "database" },
      { from: "server-2", to: "database" },
    ],
  },
  positions: {
    clients: { column: 1, row: 5 },
    "load-balancer": { column: 9, row: 5 },
    server: { column: 17, row: 1 },
    "server-2": { column: 17, row: 9 },
    database: { column: 27, row: 9 },
  },
  parts: [loadBalancer, server, cache, database],
  traffic: {
    seconds: 15,
    rates: [
      { second: 0, requestsPerSecond: 200 },
      { second: 6, requestsPerSecond: 900 },
    ],
    differentAnswers: 1000,
  },
};
