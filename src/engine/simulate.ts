import { designProblem } from "./rules";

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
  kind: "server" | "load-balancer" | "database";
  name: string;
  /** Requests it can finish each second. */
  capacity: number;
  /** Time to handle one request, when none are waiting. */
  delayMs: number;
  cost: number;
  /** Requests that can wait before new ones are dropped. */
  queueLimit: number;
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
}

export type LoadState = "calm" | "busy" | "overloaded" | "failing";

export interface ComponentSnapshot {
  state: LoadState;
  /** Arriving traffic as a share of capacity: 1 means exactly full. */
  load: number;
  waiting: number;
  /** Dropped since the run began. */
  dropped: number;
}

/** What is happening at one moment of a run. */
export interface Snapshot {
  second: number;
  requestsPerSecond: number;
  /** Average for a request that arrives now and is answered. */
  responseTimeMs: number;
  /** Of the requests being answered or dropped now, the share dropped, from 0 to 1. */
  errorRate: number;
  /** Requests sent and dropped since the run began. */
  sent: number;
  failed: number;
  /** Requests that have travelled along each connection, in design order. */
  passed: number[];
  components: Record<string, ComponentSnapshot>;
}

export interface RunResult {
  totalCost: number;
  snapshots: Snapshot[];
}

export const SNAPSHOTS_PER_SECOND = 10;

/** Throws if the design can't run. Check it first with `designProblem`. */
export function simulate(design: Design, traffic: Traffic): RunResult {
  const components = inTrafficOrder(design);
  const problem = designProblem(design);
  if (problem) throw new Error(problem);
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
    const delays = new Map<string, number>();
    const states: Snapshot["components"] = {};
    let answeredNow = 0;
    let droppedNow = 0;

    for (const component of components) {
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

      const outgoing = design.connections.filter((c) => c.from === component.id);
      if (outgoing.length === 0) answeredNow += leaving;
      design.connections.forEach((connection, i) => {
        if (connection.from !== component.id) return;
        const share = leaving / outgoing.length;
        passed[i]! += share;
        arriving.set(connection.to, (arriving.get(connection.to) ?? 0) + share);
      });
    }

    failed += droppedNow;
    const settled = answeredNow + droppedNow;
    snapshots.push({
      second,
      requestsPerSecond,
      responseTimeMs: responseTime(design, components, delays),
      errorRate: settled === 0 ? 0 : droppedNow / settled,
      sent,
      failed,
      passed: [...passed],
      components: states,
    });
  }

  return { totalCost: totalCost(design), snapshots };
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
function responseTime(design: Design, components: Component[], delays: Map<string, number>): number {
  const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / (values.length || 1);
  const onward = new Map<string, number>();
  for (const { id } of components.toReversed()) {
    const next = design.connections.filter((c) => c.from === id).map((c) => onward.get(c.to) ?? 0);
    onward.set(id, (delays.get(id) ?? 0) + average(next));
  }
  return average(components.filter((c) => c.kind === "client").map((c) => onward.get(c.id) ?? 0));
}

/** Components sorted so that each comes after everything that sends it traffic. */
function inTrafficOrder({ components, connections }: Design): Component[] {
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
