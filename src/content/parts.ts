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
export const database: Part = {
  kind: "database",
  name: "Database",
  capacity: 2000,
  delayMs: 10,
  cost: 90,
  queueLimit: 1000,
};
