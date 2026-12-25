import { describe, expect, it } from "vitest";
import { connectionProblem, designProblem } from "./rules";
import type { Component, Connection, Design } from "./simulate";

const working = (id: string, kind: "server" | "load-balancer" | "database", name: string): Component => ({
  id,
  kind,
  name,
  capacity: 100,
  delayMs: 10,
  cost: 10,
  queueLimit: 100,
});

const design = (...connections: [from: string, to: string][]): Design => ({
  components: [
    { id: "clients", kind: "client", name: "Clients" },
    working("balancer", "load-balancer", "Load balancer"),
    working("server", "server", "Server"),
    working("server-2", "server", "Server 2"),
    working("database", "database", "Database"),
    working("database-2", "database", "Database 2"),
  ],
  connections: connections.map(([from, to]): Connection => ({ from, to })),
});

describe("connecting two components", () => {
  it.each([
    ["clients", "server"],
    ["clients", "balancer"],
    ["balancer", "server"],
    ["server", "database"],
  ])("allows %s to %s", (from, to) => {
    expect(connectionProblem(design(), { from, to })).toBeUndefined();
  });

  it.each([
    ["server", "server", "itself"],
    ["server", "clients", "Clients only send requests"],
    ["clients", "database", "Put a server between them"],
    ["database", "server", "only answers requests"],
    ["balancer", "database", "only sends requests to servers"],
    ["server", "server-2", "connect a load balancer to each one"],
  ])("refuses %s to %s and says why", (from, to, reason) => {
    expect(connectionProblem(design(), { from, to })).toContain(reason);
  });

  it("refuses the same connection twice", () => {
    expect(connectionProblem(design(["clients", "server"]), { from: "clients", to: "server" })).toContain("already connected");
  });

  it("lets only a load balancer share traffic", () => {
    expect(connectionProblem(design(["balancer", "server"]), { from: "balancer", to: "server-2" })).toBeUndefined();
    expect(connectionProblem(design(["clients", "server"]), { from: "clients", to: "server-2" })).toContain("load balancer");
    expect(connectionProblem(design(["server", "database"]), { from: "server", to: "database-2" })).toContain("one database");
  });
});

describe("a design that can't run", () => {
  it.each<[string, [string, string][], string]>([
    ["clients with nowhere to send requests", [], "Connect the clients"],
    ["a load balancer with no servers", [["clients", "balancer"]], "Connect the load balancer to a server"],
    [
      "one of several servers without a database",
      [["clients", "balancer"], ["balancer", "server"], ["balancer", "server-2"], ["server", "database"]],
      "Connect server 2 to a database",
    ],
    ["a connection that isn't allowed", [["clients", "database"]], "Put a server between them"],
    ["a connection to a component that isn't there", [["clients", "gone"]], "isn't there"],
  ])("has %s", (_, connections, problem) => {
    expect(designProblem(design(...connections))).toContain(problem);
  });

  it("has no clients", () => {
    expect(designProblem({ components: [], connections: [] })).toContain("no clients");
  });
});

it("a design can run with components that get no traffic", () => {
  expect(designProblem(design(["clients", "server"], ["server", "database"]))).toBeUndefined();
});
