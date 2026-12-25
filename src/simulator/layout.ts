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

/** The smallest mat. A larger screen adds spare cells around it, so positions can be negative. */
export const MAT_COLUMNS = 34;
export const MAT_ROWS = 17;

/** Extra cells on each side of the smallest mat: left and right, top and bottom. */
export interface Spare {
  columns: number;
  rows: number;
}

// How many cells a Component covers, labels included, and how far apart two must be.
const TOY_COLUMNS = 4;
const TOY_ROWS = 7;
const COLUMNS_APART = TOY_COLUMNS + 2;
const ROWS_APART = TOY_ROWS + 1;

const between = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const everySpot = (columns: number[], rows: number[]) =>
  rows.flatMap((row) => columns.map((column): Position => ({ column, row })));

// The last place a Component fits, with one free cell around the edge of the mat.
const LAST_COLUMN = MAT_COLUMNS - 1 - TOY_COLUMNS;
const LAST_ROW = MAT_ROWS - 1 - TOY_ROWS;
// Tidy spots first, with room for connections between them. Then anywhere.
const tidySpots = everySpot([1, 10, 19, 28], [1, 9]);
const everySpotOn = (spare: Spare) =>
  everySpot(between(1 - spare.columns, LAST_COLUMN + spare.columns), between(1 - spare.rows, LAST_ROW + spare.rows));

/** The nearest position that is on the mat. */
export function keepOnMat({ column, row }: Position, spare: Spare): Position {
  const within = (value: number, extra: number, last: number) => Math.min(Math.max(value, 1 - extra), last + extra);
  return { column: within(column, spare.columns, LAST_COLUMN), row: within(row, spare.rows, LAST_ROW) };
}

/** The spare cells needed to show every Component, wherever a larger screen let it go. */
export function spareNeeded({ positions }: Layout): Spare {
  const all = Object.values(positions);
  return {
    columns: Math.max(0, ...all.flatMap(({ column }) => [1 - column, column - LAST_COLUMN])),
    rows: Math.max(0, ...all.flatMap(({ row }) => [1 - row, row - LAST_ROW])),
  };
}

function isOnMat(position: Position, spare: Spare): boolean {
  const { column, row } = keepOnMat(position, spare);
  return column === position.column && row === position.row;
}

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

/** Adds a Component near others of its kind. Returns nothing when the mat is full. */
export function add(
  layout: Layout,
  part: Part,
  spare: Spare,
): { layout: Layout; id: string; name: string } | undefined {
  const { design, positions } = layout;
  const alike = design.components.findLast((c) => c.kind === part.kind);
  const near = alike && positions[alike.id]!;
  const distance = (spot: Position) =>
    near ? Math.hypot(spot.column - near.column, spot.row - near.row) : 0;
  const position =
    tidySpots.toSorted((a, b) => distance(a) - distance(b)).find((spot) => fits(layout, spot)) ??
    everySpotOn(spare).find((spot) => fits(layout, spot));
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
export function nextFree(layout: Layout, id: string, step: Position, spare: Spare): Position | undefined {
  let { column, row } = layout.positions[id]!;
  do {
    column += step.column;
    row += step.row;
    if (!isOnMat({ column, row }, spare)) return undefined;
  } while (!fits(layout, { column, row }, id));
  return { column, row };
}
