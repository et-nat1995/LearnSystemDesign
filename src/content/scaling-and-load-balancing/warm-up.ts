import type { Scenario } from "../../simulator/scenario";
import { database, loadBalancer, server } from "../parts";

/** Traffic climbs past what a single server can handle. */
export const warmUp: Scenario = {
  title: "One server, rising traffic",
  intro: "Traffic starts gently, then keeps climbing. Run it and watch what happens, then change the design so it copes.",
  design: {
    components: [
      { id: "clients", kind: "client", name: "Clients" },
      { ...server, id: "server" },
      { ...database, id: "database" },
    ],
    connections: [
      { from: "clients", to: "server" },
      { from: "server", to: "database" },
    ],
  },
  positions: {
    clients: { column: 1, row: 1 },
    server: { column: 19, row: 1 },
    database: { column: 28, row: 1 },
  },
  parts: [loadBalancer, server, database],
  traffic: {
    seconds: 15,
    rates: [
      { second: 0, requestsPerSecond: 200 },
      { second: 6, requestsPerSecond: 800 },
    ],
  },
};
