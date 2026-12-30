import { cacheRoutes, designProblem } from "./rules";

/**
 * The simulation engine. Pure: the same design and traffic always give the
 * same result. Requests are treated as a steady flow, not one by one.
 */

export interface Clients {
  id: string;
  kind: "client";
  name: string;
}

export interface WorkingComponent {
  id: string;
  kind: "server" | "load-balancer" | "cache" | "database" | "queue" | "worker";
  name: string;
  /** Requests it can finish each second. For a queue, the jobs it can hand out, if its workers can take them. */
  capacity: number;
  /** Time to handle one request, when none are waiting. */
  delayMs: number;
  cost: number;
  /** Requests or jobs that can wait before new ones are dropped. */
  queueLimit: number;
  /** Seconds a cache keeps an answer before it has to be fetched again. Every cache has one, and nothing else does. */
  timeToLive?: number;
}

export type Component = Clients | WorkingComponent;

export interface Connection {
  from: string;
  to: string;
}

export interface Design {
  components: Component[];
  connections: Connection[];
}

export interface Traffic {
  seconds: number;
  /** Points in time order. The rate moves evenly between them, then holds. */
  rates: { second: number; requestsPerSecond: number }[];
  /**
   * How many different answers the requests ask for, each equally often. Without it no request is
   * ever repeated, so a cache can't help.
   */
  differentAnswers?: number;
}

export type LoadState = "calm" | "busy" | "overloaded" | "failing";

export interface ComponentSnapshot {
  state: LoadState;
  /** Arriving traffic as a share of capacity: 1 means exactly full. For a queue, the share of its room in use. */
  load: number;
  waiting: number;
  /** Dropped since the run began. */
  dropped: number;
  /** For a cache, the share of requests it answers itself, from 0 to 1. */
  hitRate?: number;
}

/** What is happening at one moment of a run. */
export interface Snapshot {
  second: number;
  requestsPerSecond: number;
  /** Average for a request that arrives now and is answered. */
  responseTimeMs: number;
  /** Of the requests being answered or dropped now, the share dropped, from 0 to 1. */
  errorRate: number;
  /**
   * The longest it will take to finish a job that a server hands over now, in seconds. Counts from
   * then, and is 0 while there are no jobs.
   */
  jobSeconds: number;
  /** Requests sent and dropped since the run began. */
  sent: number;
  failed: number;
  /** Requests that have travelled along each connection, in design order. */
  passed: number[];
  components: Record<string, ComponentSnapshot>;
}

export interface RunResult {
  totalCost: number;
  /** The oldest an answer can be, in seconds: the longest time to live of the caches in use. */
  stalestAnswerSeconds: number;
  snapshots: Snapshot[];
}

export const SNAPSHOTS_PER_SECOND = 10;

/** Throws if the design can't run. Check it first with `designProblem`. */
export function simulate(design: Design, traffic: Traffic): RunResult {
  const components = inTrafficOrder(design);
  const problem = designProblem(design);
  if (problem) throw new Error(problem);
  const cached = cacheRoutes(design);
  /** For each cache, the share of all the different answers it holds. */
  const held = new Map<string, number>();
  const waiting = new Map<string, number>();
  const dropped = new Map<string, number>();
  const passed = design.connections.map(() => 0);
  const snapshots: Snapshot[] = [];
  let sent = 0;
  let failed = 0;

  for (let step = 0; step < traffic.seconds * SNAPSHOTS_PER_SECOND; step++) {
    const second = step / SNAPSHOTS_PER_SECOND;
    const requestsPerSecond = rateAt(traffic, second);
    const arriving = new Map<string, number>();
    /** What each server asks its cache for. */
    const asking = new Map<Connection, number>();
    const delays = new Map<string, number>();
    const states: Snapshot["components"] = {};
    /** Sends requests along a connection. */
    const send = (connection: Connection, requests: number) => {
      passed[design.connections.indexOf(connection)]! += requests;
      arriving.set(connection.to, (arriving.get(connection.to) ?? 0) + requests);
    };
    let answeredNow = 0;
    let droppedNow = 0;
    let jobSeconds = 0;
    /** Seconds a job waits in the queue that feeds each worker. */
    const queued = new Map<string, number>();

    for (const component of components) {
      if (component.kind === "queue") {
        const workers = receiversOf(design, component);
        const workersFinish = workers.reduce((sum, worker) => sum + worker.capacity, 0);
        const handsOut = Math.min(component.capacity, workersFinish);
        const arrived = arriving.get(component.id) ?? 0;
        const result = work({ ...component, capacity: handsOut }, arrived, waiting.get(component.id) ?? 0);
        const droppedSoFar = (dropped.get(component.id) ?? 0) + result.dropped;
        waiting.set(component.id, result.waiting);
        dropped.set(component.id, droppedSoFar);
        // The client has its answer once the job is queued, however long the job then waits.
        delays.set(component.id, component.delayMs);
        answeredNow += arrived - result.dropped;
        droppedNow += result.dropped;
        const load = result.waiting / component.queueLimit;
        states[component.id] = {
          state: loadState(load, 0, result.dropped),
          load,
          waiting: result.waiting,
          dropped: droppedSoFar,
        };
        // Workers take no more than they can finish, so none ever has a waiting line of its own.
        const busy = result.finished / (workersFinish / SNAPSHOTS_PER_SECOND);
        for (const worker of workers) {
          queued.set(worker.id, result.waiting / handsOut);
          const connection = design.connections.find((c) => c.from === component.id && c.to === worker.id)!;
          send(connection, (worker.capacity / SNAPSHOTS_PER_SECOND) * busy);
        }
        continue;
      }

      let leaving: number;
      if (component.kind === "client") {
        leaving = requestsPerSecond / SNAPSHOTS_PER_SECOND;
        sent += leaving;
        states[component.id] = { state: "calm", load: 0, waiting: 0, dropped: 0 };
      } else {
        const arrived = arriving.get(component.id) ?? 0;
        const result = work(component, arrived, waiting.get(component.id) ?? 0);
        const droppedSoFar = (dropped.get(component.id) ?? 0) + result.dropped;
        leaving = result.finished;
        waiting.set(component.id, result.waiting);
        dropped.set(component.id, droppedSoFar);
        delays.set(component.id, component.delayMs + (result.waiting / component.capacity) * 1000);
        droppedNow += result.dropped;
        const load = (arrived * SNAPSHOTS_PER_SECOND) / component.capacity;
        states[component.id] = {
          state: loadState(load, result.waiting, result.dropped),
          load,
          waiting: result.waiting,
          dropped: droppedSoFar,
        };
      }

      if (component.kind === "worker") {
        const wait = queued.get(component.id);
        if (leaving > 0) jobSeconds = Math.max(jobSeconds, (wait ?? 0) + delays.get(component.id)! / 1000);
        // Clients already have their answers for jobs that came from a queue.
        if (wait === undefined) answeredNow += leaving;
        continue;
      }

      if (component.kind === "cache") {
        const hitRate = held.get(component.id) ?? 0;
        const misses = leaving * (1 - hitRate);
        states[component.id]!.hitRate = hitRate;
        held.set(component.id, refill(hitRate, leaving, component.timeToLive ?? 0, traffic.differentAnswers));
        answeredNow += leaving - misses;
        // The servers fetch what is missing, each from its own database.
        const asked = arriving.get(component.id) ?? 0;
        for (const { toCache, toDatabase } of cached) {
          if (toCache.to !== component.id) continue;
          const share = asked === 0 ? 0 : asking.get(toCache)! / asked;
          send(toDatabase, misses * share);
        }
        continue;
      }

      const route = cached.find(({ toCache }) => toCache.from === component.id);
      if (route) {
        asking.set(route.toCache, leaving);
        send(route.toCache, leaving);
        continue;
      }
      const outgoing = design.connections.filter((c) => c.from === component.id);
      if (outgoing.length === 0) answeredNow += leaving;
      for (const connection of outgoing) send(connection, leaving / outgoing.length);
    }

    failed += droppedNow;
    const settled = answeredNow + droppedNow;
    snapshots.push({
      second,
      requestsPerSecond,
      responseTimeMs: responseTime(design, components, delays, states),
      errorRate: settled === 0 ? 0 : droppedNow / settled,
      jobSeconds,
      sent,
      failed,
      passed: [...passed],
      components: states,
    });
  }

  const isUsed = (id: string) => design.connections.some((c, i) => c.to === id && passed[i]! > 0);
  const stalestAnswerSeconds = Math.max(0, ...components.map((c) => (c.kind === "cache" && isUsed(c.id) && c.timeToLive) || 0));
  return { totalCost: totalCost(design), stalestAnswerSeconds, snapshots };
}

/**
 * The share of answers a cache holds after one step. Each miss is stored, and every answer is
 * thrown away at the end of its time to live. Solved for the end of the step, so it settles
 * smoothly however busy the cache is.
 * shortcut: an answer is stored even if the database drops the request for it. Follow what the
 * database finishes if a Chapter needs a cache that can't refill.
 */
function refill(held: number, requests: number, timeToLive: number, differentAnswers = Infinity): number {
  if (timeToLive <= 0) return 0;
  const asked = requests / differentAnswers; // How often each answer is asked for in this step.
  return (held + asked) / (1 + asked + 1 / (timeToLive * SNAPSHOTS_PER_SECOND));
}

/** The Components that this one sends requests or jobs to. */
function receiversOf({ components, connections }: Design, { id }: Component): WorkingComponent[] {
  const connected = (c: Component) => connections.some((x) => x.from === id && x.to === c.id);
  return components.filter((c): c is WorkingComponent => c.kind !== "client" && connected(c));
}

/** The cost of every Component, whether or not it gets any traffic. */
export function totalCost({ components }: Design): number {
  return components.reduce((sum, c) => sum + (c.kind === "client" ? 0 : c.cost), 0);
}

/** One step of a Component's work: finish what it can, queue the rest, drop what doesn't fit. */
function work(component: WorkingComponent, arrived: number, alreadyWaiting: number) {
  const toDo = alreadyWaiting + arrived;
  const finished = Math.min(toDo, component.capacity / SNAPSHOTS_PER_SECOND);
  const left = toDo - finished;
  const waiting = Math.min(left, component.queueLimit);
  return { finished, waiting, dropped: left - waiting };
}

function loadState(load: number, waiting: number, droppedNow: number): LoadState {
  if (droppedNow > 0) return "failing";
  if (load > 1 || waiting > 0) return "overloaded";
  return load > 0.7 ? "busy" : "calm";
}

function rateAt({ rates }: Traffic, second: number): number {
  const next = rates.findIndex((point) => point.second > second);
  if (next === -1) return rates.at(-1)?.requestsPerSecond ?? 0;
  const to = rates[next]!;
  const from = rates[next - 1] ?? to;
  if (from === to) return to.requestsPerSecond;
  const progress = (second - from.second) / (to.second - from.second);
  return from.requestsPerSecond + (to.requestsPerSecond - from.requestsPerSecond) * progress;
}

/** Average time along the paths a request can take, starting from the clients. */
function responseTime(
  design: Design,
  components: Component[],
  delays: Map<string, number>,
  states: Snapshot["components"],
): number {
  const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / (values.length || 1);
  const onward = new Map<string, number>();
  const cached = cacheRoutes(design);
  for (const { id, kind } of components.toReversed()) {
    const route = cached.find(({ toCache }) => toCache.from === id);
    const next = design.connections.filter((c) => c.from === id).map((c) => onward.get(c.to) ?? 0);
    // Every request asks the cache, and only a miss goes on to the database.
    let rest = route
      ? onward.get(route.toCache.to)! + (1 - (states[route.toCache.to]!.hitRate ?? 0)) * onward.get(route.toDatabase.to)!
      : average(next);
    if (kind === "queue") rest = 0; // Nobody waits for the workers behind it.
    onward.set(id, (delays.get(id) ?? 0) + rest);
  }
  return average(components.filter((c) => c.kind === "client").map((c) => onward.get(c.id) ?? 0));
}

/** Components sorted so that each comes after everything that sends it traffic. */
function inTrafficOrder(design: Design): Component[] {
  const { components } = design;
  // A database hears from a server only after the server's cache has been asked.
  const afterCaches = cacheRoutes(design).map(({ toCache, toDatabase }) => ({ from: toCache.to, to: toDatabase.to }));
  const connections = [...design.connections, ...afterCaches];
  const ordered: Component[] = [];
  let left = components;
  while (left.length > 0) {
    const ready = left.filter((c) => !connections.some((x) => x.to === c.id && left.some((l) => l.id === x.from)));
    if (ready.length === 0) throw new Error("These connections form a loop, so traffic would never finish.");
    ordered.push(...ready);
    left = left.filter((c) => !ready.includes(c));
  }
  return ordered;
}
