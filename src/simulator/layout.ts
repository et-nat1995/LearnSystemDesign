import type { Connection, Design, WorkingComponent } from "../engine/simulate";

/** The top left of a Component, in mat cells. */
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

export const MAT_COLUMNS = 34;
export const MAT_ROWS = 16;

// How many cells a Component covers, labels included, and how far apart two must be.
const TOY_COLUMNS = 4;
const TOY_ROWS = 7;
const COLUMNS_APART = TOY_COLUMNS + 2;
const ROWS_APART = TOY_ROWS + 1;

const between = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const everySpot = (columns: number[], rows: number[]) =>
  rows.flatMap((row) => columns.map((column): Position => ({ column, row })));

// One free cell around the edge of the mat, except below the labels.
const columns = between(1, MAT_COLUMNS - 1 - TOY_COLUMNS);
const rows = between(1, MAT_ROWS - TOY_ROWS);
// Tidy spots first, with room for connections between them. Then anywhere.
const tidySpots = everySpot([1, 10, 19, 28], [1, 9]);
const allSpots = everySpot(columns, rows);

/** The nearest position that is on the mat. */
export function keepOnMat({ column, row }: Position): Position {
  const within = (value: number, allowed: number[]) => Math.min(Math.max(value, allowed[0]!), allowed.at(-1)!);
  return { column: within(column, columns), row: within(row, rows) };
}

/** Whether a Component can sit here without leaving the mat or crowding another. */
export function fits({ positions }: Layout, { column, row }: Position, movingId?: string): boolean {
  if (!columns.includes(column) || !rows.includes(row)) return false;
  return Object.entries(positions).every(
    ([id, other]) =>
      id === movingId ||
      Math.abs(other.column - column) >= COLUMNS_APART ||
      Math.abs(other.row - row) >= ROWS_APART,
  );
}

/** Adds a Component near others of its kind. Returns nothing when the mat is full. */
export function add(layout: Layout, part: Part): { layout: Layout; id: string; name: string } | undefined {
  const { design, positions } = layout;
  const alike = design.components.findLast((c) => c.kind === part.kind);
  const near = alike && positions[alike.id]!;
  const distance = (spot: Position) =>
    near ? Math.hypot(spot.column - near.column, spot.row - near.row) : 0;
  const position =
    tidySpots.toSorted((a, b) => distance(a) - distance(b)).find((spot) => fits(layout, spot)) ??
    allSpots.find((spot) => fits(layout, spot));
  if (!position) return undefined;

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

/** The next free spot in one direction, passing over other Components. */
export function nextFree(layout: Layout, id: string, step: Position): Position | undefined {
  let { column, row } = layout.positions[id]!;
  while (columns.includes(column) && rows.includes(row)) {
    column += step.column;
    row += step.row;
    if (fits(layout, { column, row }, id)) return { column, row };
  }
  return undefined;
}
