import { expect, it } from "vitest";
import { database, server } from "../content/parts";
import { simulate, type Component, type Connection, type Design } from "../engine/simulate";
import { describeEnd } from "./describeRun";

const components: Component[] = [
  { id: "clients", kind: "client", name: "Clients" },
  { ...server, id: "server" },
  { ...server, id: "server-2", name: "Server 2" },
  { ...database, id: "database" },
];
const connections: Connection[] = [
  { from: "clients", to: "server" },
  { from: "server", to: "database" },
];

function endOf(design: Design) {
  const { snapshots } = simulate(design, { seconds: 10, rates: [{ second: 0, requestsPerSecond: 1000 }] });
  return describeEnd(design, snapshots.at(-1)!);
}

it("a failed run names a server that gets no requests", () => {
  expect(endOf({ components, connections })).toContain("Nothing sends requests to server 2, so connect it");
});

it("a failed run with every server in use suggests more of them", () => {
  const used = components.filter((c) => c.id !== "server-2");
  expect(endOf({ components: used, connections })).toContain("between more servers");
});
