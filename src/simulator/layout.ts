import type { Component, Connection, Design, WorkingComponent } from "../engine/simulate";

/** The top left of a Component, in mat cells. The mat has no edges, so either can be negative. */
export interface Position {
  column: number;
  row: number;
}

/** A design and where its Components sit. Edits return a new one. */
export interface Layout {
  design: Design;
  positions: Record<string, Position>;
}

/** A Component the Learner can add. */
export type Part = Omit<WorkingComponent, "id">;

// How many cells a Component covers, labels included, and how far apart two must be.
const TOY_COLUMNS = 4;
const TOY_ROWS = 7;
const COLUMNS_APART = TOY_COLUMNS + 2;
const ROWS_APART = TOY_ROWS + 1;

/** Whether a Component can sit here without crowding another. */
export function fits({ positions }: Layout, { column, row }: Position, movingId?: string): boolean {
  return Object.entries(positions).every(
    ([id, other]) =>
      id === movingId ||
      Math.abs(other.column - column) >= COLUMNS_APART ||
      Math.abs(other.row - row) >= ROWS_APART,
  );
}

/** The middle of a set of positions. It can fall between two cells. */
export function middleOf(positions: Position[]): Position {
  const middle = (values: number[]) => (Math.min(...values) + Math.max(...values)) / 2;
  return { column: middle(positions.map((p) => p.column)), row: middle(positions.map((p) => p.row)) };
}

/** What a new Component should be placed near: the last of its kind, or else the middle of the design. */
export function placeNear({ design, positions }: Layout, part: Part): Position {
  const alike = design.components.findLast((c) => c.kind === part.kind);
  return alike ? positions[alike.id]! : middleOf(Object.values(positions));
}

/** Adds a Component at a free position. */
export function add(layout: Layout, part: Part, position: Position): { layout: Layout; id: string; name: string } {
  const { design, positions } = layout;
  let number = 1;
  const label = () => (number === 1 ? part.name : `${part.name} ${number}`);
  while (design.components.some((c) => c.name === label())) number++;
  const name = label();
  const id = name.toLowerCase().replaceAll(" ", "-");
  return {
    id,
    name,
    layout: {
      design: { ...design, components: [...design.components, { ...part, id, name }] },
      positions: { ...positions, [id]: position },
    },
  };
}

export function remove({ design, positions }: Layout, id: string): Layout {
  const { [id]: _, ...others } = positions;
  return {
    design: {
      components: design.components.filter((c) => c.id !== id),
      connections: design.connections.filter((c) => c.from !== id && c.to !== id),
    },
    positions: others,
  };
}

export function connect(layout: Layout, connection: Connection): Layout {
  const { design } = layout;
  return { ...layout, design: { ...design, connections: [...design.connections, connection] } };
}

export function disconnect(layout: Layout, { from, to }: Connection): Layout {
  const { design } = layout;
  const connections = design.connections.filter((c) => c.from !== from || c.to !== to);
  return { ...layout, design: { ...design, connections } };
}

/** Moves a Component and leaves the design itself untouched. */
export function move(layout: Layout, id: string, position: Position): Layout {
  return { ...layout, positions: { ...layout.positions, [id]: position } };
}

/** Changes how many seconds a cache keeps its answers. */
export function setTimeToLive(layout: Layout, id: string, timeToLive: number): Layout {
  const { design } = layout;
  const components = design.components.map((c) => (c.id === id && c.kind === "cache" ? { ...c, timeToLive } : c));
  return { ...layout, design: { ...design, components } };
}

/** The next free spot in one direction, passing over other Components. */
export function nextFree(layout: Layout, id: string, step: Position): Position {
  let { column, row } = layout.positions[id]!;
  do {
    column += step.column;
    row += step.row;
  } while (!fits(layout, { column, row }, id));
  return { column, row };
}

// A record, so that leaving out a new kind is a type error.
const kinds: Record<Component["kind"], true> = {
  client: true,
  server: true,
  "load-balancer": true,
  cache: true,
  database: true,
  queue: true,
  worker: true,
};

/** Whether saved data holds a layout that can be drawn and priced. */
export function isLayout(value: unknown): value is Layout {
  const { design, positions } = (value ?? {}) as Partial<Layout>;
  if (!Array.isArray(design?.components) || !Array.isArray(design.connections) || !positions) return false;
  const { components, connections } = design as Design;
  const exists = (id: string) => components.some((c) => c.id === id);
  return (
    components.length > 0 &&
    components.every(
      (c) =>
        Object.hasOwn(kinds, c?.kind) &&
        typeof c.name === "string" &&
        (c.kind === "client" || Number.isFinite(c.cost)) &&
        (c.kind !== "cache" || c.timeToLive! > 0) &&
        Number.isFinite(positions[c.id]?.column) &&
        Number.isFinite(positions[c.id]?.row),
    ) &&
    connections.every((c) => exists(c?.from) && exists(c?.to))
  );
}
