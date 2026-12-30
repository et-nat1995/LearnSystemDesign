import type { Scenario } from "../../simulator/scenario";
import { loadBalancer, queue, server, worker } from "../parts";

/** The server copes with the traffic, but it waits for a worker that can't. */
export const warmUp: Scenario = {
  title: "One worker, one burst",
  intro: "Each request sets off a job, and the server waits for the worker to finish it. Run the traffic and watch the worker, then change the design so it copes.",
  design: {
    components: [
      { id: "clients", kind: "client", name: "Clients" },
      { ...server, id: "server" },
      { ...worker, id: "worker" },
    ],
    connections: [
      { from: "clients", to: "server" },
      { from: "server", to: "worker" },
    ],
  },
  positions: {
    clients: { column: 1, row: 5 },
    server: { column: 11, row: 5 },
    worker: { column: 27, row: 5 },
  },
  parts: [loadBalancer, server, queue, worker],
  traffic: {
    seconds: 20,
    rates: [
      { second: 0, requestsPerSecond: 50 },
      { second: 3, requestsPerSecond: 50 },
      { second: 5, requestsPerSecond: 400 },
      { second: 11, requestsPerSecond: 400 },
      { second: 13, requestsPerSecond: 50 },
    ],
  },
};
