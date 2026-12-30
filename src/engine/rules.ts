import type { Component, Connection, Design } from "./simulate";

/** What each kind of Component may send requests to. */
const receivers: Record<Component["kind"], Component["kind"][]> = {
  client: ["server", "load-balancer"],
  "load-balancer": ["server"],
  server: ["cache", "database", "queue", "worker"],
  cache: [],
  database: [],
  queue: ["worker"],
  worker: [],
};

/** Whether this kind of Component passes requests on to others. */
export const sendsRequests = (kind: Component["kind"]) => receivers[kind].length > 0;

/** The two connections of each server that uses a cache: requests ask the cache, and go to the database for what it lacks. */
export function cacheRoutes({ components, connections }: Design): { toCache: Connection; toDatabase: Connection }[] {
  const isKind = (id: string, kind: Component["kind"]) => components.some((c) => c.id === id && c.kind === kind);
  return connections.flatMap((toCache) => {
    if (!isKind(toCache.to, "cache")) return [];
    const toDatabase = connections.find((c) => c.from === toCache.from && isKind(c.to, "database"));
    return toDatabase ? [{ toCache, toDatabase }] : [];
  });
}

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
  const kindOf = (id: string) => design.components.find((c) => c.id === id)?.kind;
  if (target.kind === "worker") {
    const senders = design.connections.filter((c) => c.to === to).map((c) => kindOf(c.from));
    if (senders.includes("queue") || (senders.length > 0 && source.kind === "queue")) {
      return "A worker takes jobs from one queue, or straight from servers, but not both. Remove its current connection first.";
    }
  }
  if (existing.length === 0 || source.kind === "load-balancer" || source.kind === "queue") return undefined;
  if (source.kind === "server") {
    const used = [target.kind, ...existing.map((c) => kindOf(c.to))];
    if (used.includes("queue") || used.includes("worker")) {
      return "A server that hands jobs to a queue or a worker sends them to one place, and uses nothing else here. Remove its current connection first.";
    }
    const alike = existing.some((c) => kindOf(c.to) === target.kind);
    return alike ? `A server uses one ${target.kind} here. Remove its current connection first.` : undefined;
  }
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
    const receiving = components.filter((c) => next.includes(c.id));
    if (component.kind === "server" && receiving.length > 0 && receiving.every((c) => c.kind === "cache")) {
      return `Connect ${inSentence(component.name)} to a database too, because a cache starts empty.`;
    }
    if (next.length === 0 && sendsRequests(component.kind)) return deadEnd(component, components);
    reached.push(...receiving.filter((c) => !reached.includes(c)));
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
      return `Clients can't use a ${target.kind} directly. Put a server between them.`;
    case "load-balancer":
      return "A load balancer only sends requests to servers.";
    case "server":
      return `A server can't send requests to ${inSentence(target.name)}. To share traffic between servers, connect a load balancer to each one.`;
    case "cache":
      return "A cache only answers requests. The server goes to the database for what the cache doesn't have, so connect the server to both.";
    case "database":
      return "A database only answers requests, so it can't send them on.";
    case "queue":
      return "A queue only hands jobs to workers.";
    case "worker":
      return "A worker finishes its jobs itself, so it can't send them on.";
  }
}

function deadEnd({ kind, name }: Component, components: Component[]): string {
  if (kind === "queue") return `Connect ${inSentence(name)} to a worker, so that its jobs get done.`;
  const hasWorkers = components.some((c) => c.kind === "worker");
  const afterServer = hasWorkers ? "a queue or a worker" : "a database";
  const receiver = kind === "client" ? "a server or a load balancer" : kind === "server" ? afterServer : "a server";
  return `Connect ${inSentence(name)} to ${receiver}, so requests can be answered.`;
}

const capitalised = (sentence: string) => sentence.charAt(0).toUpperCase() + sentence.slice(1);
