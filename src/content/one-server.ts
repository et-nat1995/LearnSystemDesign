import type { Scenario } from "../simulator/scenario";

/** Traffic climbs past what a single server can handle. */
export const oneServer: Scenario = {
  title: "One server, rising traffic",
  intro: "Traffic starts gently, then keeps climbing. Run it and watch what happens.",
  design: {
    components: [
      { id: "clients", kind: "client", name: "Clients" },
      { id: "server", kind: "server", name: "Server", capacity: 500, delayMs: 40, cost: 50, queueLimit: 1000 },
      { id: "database", kind: "database", name: "Database", capacity: 2000, delayMs: 10, cost: 90, queueLimit: 1000 },
    ],
    connections: [
      { from: "clients", to: "server" },
      { from: "server", to: "database" },
    ],
  },
  positions: {
    clients: { column: 1, row: 2 },
    server: { column: 16, row: 2 },
    database: { column: 31, row: 2 },
  },
  traffic: {
    seconds: 15,
    rates: [
      { second: 0, requestsPerSecond: 200 },
      { second: 6, requestsPerSecond: 800 },
    ],
  },
};
