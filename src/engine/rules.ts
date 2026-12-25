import type { Component, Connection, Design } from "./simulate";

/** What each kind of Component may send requests to. */
const receivers: Record<Component["kind"], Component["kind"][]> = {
  client: ["server", "load-balancer"],
  "load-balancer": ["server"],
  server: ["database"],
  database: [],
};

/** Whether this kind of Component passes requests on to others. */
export const sendsRequests = (kind: Component["kind"]) => receivers[kind].length > 0;

/** Says why a connection can't be added to a design, or nothing if it can. */
export function connectionProblem(design: Design, { from, to }: Connection): string | undefined {
  const source = design.components.find((c) => c.id === from);
  const target = design.components.find((c) => c.id === to);
  if (!source || !target) return "This connection joins a component that isn't there.";
  if (source === target) return "A component can't send requests to itself.";
  if (!receivers[source.kind].includes(target.kind)) return notAllowed(source, target);

  const existing = design.connections.filter((c) => c.from === from);
  if (existing.some((c) => c.to === to)) {
    return capitalised(`${inSentence(source.name)} and ${inSentence(target.name)} are already connected.`);
  }
  if (existing.length === 0 || source.kind === "load-balancer") return undefined;
  if (source.kind === "server") return "A server uses one database here. Remove its current connection first.";
  return "Clients send every request to one place. Remove their current connection first, or use a load balancer to share the traffic.";
}

/** Says why a design can't run, or nothing if every request can be answered. */
export function designProblem(design: Design): string | undefined {
  const { components, connections } = design;
  for (const connection of connections) {
    const others = { components, connections: connections.filter((c) => c !== connection) };
    const problem = connectionProblem(others, connection);
    if (problem) return problem;
  }

  const reached: Component[] = components.filter((c) => c.kind === "client");
  if (reached.length === 0) return "This design has no clients, so nothing sends requests.";
  // Grows as it is walked, to follow requests from the clients onward.
  for (const component of reached) {
    const next = connections.filter((c) => c.from === component.id).map((c) => c.to);
    if (next.length === 0 && sendsRequests(component.kind)) return deadEnd(component);
    reached.push(...components.filter((c) => next.includes(c.id) && !reached.includes(c)));
  }
  return undefined;
}

/** A Component's name as it reads inside a sentence: "the server", but "server 2". */
export function inSentence(name: string): string {
  return /\d$/.test(name) ? name.toLowerCase() : `the ${name.toLowerCase()}`;
}

function notAllowed(source: Component, target: Component): string {
  if (target.kind === "client") return "Clients only send requests, so nothing can connect to them.";
  switch (source.kind) {
    case "client":
      return "Clients can't use a database directly. Put a server between them.";
    case "load-balancer":
      return "A load balancer only sends requests to servers.";
    case "server":
      return "A server only sends requests to a database. To share traffic between servers, connect a load balancer to each one.";
    case "database":
      return "A database only answers requests, so it can't send them on.";
  }
}

function deadEnd({ kind, name }: Component): string {
  const receiver = kind === "client" ? "a server or a load balancer" : kind === "server" ? "a database" : "a server";
  return `Connect ${inSentence(name)} to ${receiver}, so requests can be answered.`;
}

const capitalised = (sentence: string) => sentence.charAt(0).toUpperCase() + sentence.slice(1);
