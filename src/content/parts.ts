import type { Part } from "../simulator/layout";

export const loadBalancer: Part = {
  kind: "load-balancer",
  name: "Load balancer",
  capacity: 5000,
  delayMs: 5,
  cost: 30,
  queueLimit: 1000,
};
export const server: Part = { kind: "server", name: "Server", capacity: 500, delayMs: 40, cost: 50, queueLimit: 1000 };
export const cache: Part = {
  kind: "cache",
  name: "Cache",
  capacity: 10_000,
  delayMs: 2,
  cost: 40,
  queueLimit: 1000,
  timeToLive: 60,
};
export const queue: Part = { kind: "queue", name: "Queue", capacity: 10_000, delayMs: 5, cost: 30, queueLimit: 10_000 };
export const worker: Part = { kind: "worker", name: "Worker", capacity: 150, delayMs: 200, cost: 40, queueLimit: 1000 };
export const database: Part = {
  kind: "database",
  name: "Database",
  capacity: 2000,
  delayMs: 10,
  cost: 90,
  queueLimit: 1000,
};
