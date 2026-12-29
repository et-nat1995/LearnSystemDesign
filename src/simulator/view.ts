import { LINE_GAP, MAT_CELL, TOY_AREA } from "../artwork/measures";
import { fits, middleOf, type Layout, type Position } from "./layout";

/** A point or a distance on screen, in pixels. Places on the mat are measured from its element's top left. */
export interface Point {
  x: number;
  y: number;
}

/** A rectangle on screen, such as the part of the mat that nothing covers. */
export interface Area extends Point {
  width: number;
  height: number;
}

/** How many pixels a press can wobble and still be a click. */
export const CLICK_WOBBLE = 4;

/** How far the mat is panned: where the corner of its cell 0, 0 is on screen. */
export type Pan = Point;

/** The top left corner of a mat cell on screen, or on the mat itself if no pan is given. */
export function cornerOf({ column, row }: Position, pan: Pan = { x: 0, y: 0 }): Point {
  return { x: pan.x + column * MAT_CELL, y: pan.y + row * MAT_CELL };
}

/** The mat cell whose top left corner is nearest to a point on screen. */
export function cellNear({ x, y }: Point, pan: Pan): Position {
  // Adding 0 turns -0 into 0.
  return { column: Math.round((x - pan.x) / MAT_CELL) + 0, row: Math.round((y - pan.y) / MAT_CELL) + 0 };
}

/** Puts the middle of a design in the middle of the clear area. */
export function centre(positions: Position[], area: Area): Pan {
  const { column, row } = middleOf(positions);
  return {
    x: area.x + (area.width - TOY_AREA.width) / 2 - TOY_AREA.x - column * MAT_CELL,
    y: area.y + (area.height - TOY_AREA.height) / 2 - TOY_AREA.y - row * MAT_CELL,
  };
}

/** The nearest pan that shows all of a Component in the clear area, with a small gap around it. */
export function reveal(position: Position, pan: Pan, area: Area): Pan {
  const corner = cornerOf(position, pan);
  // How far to slide one way. An area too small for a Component shows its top left.
  const slide = (start: number, length: number, areaStart: number, areaLength: number) => {
    const before = areaStart + LINE_GAP - start;
    const after = areaStart + areaLength - LINE_GAP - (start + length);
    return Math.max(before, Math.min(after, 0));
  };
  return {
    x: pan.x + slide(corner.x + TOY_AREA.x, TOY_AREA.width, area.x, area.width),
    y: pan.y + slide(corner.y + TOY_AREA.y, TOY_AREA.height, area.y, area.height),
  };
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** The nearest pan that leaves at least one whole Component in the clear area. */
export function limitPan(pan: Pan, positions: Position[], area: Area): Pan {
  const allowed = positions.map((position) => reveal(position, pan, area));
  return allowed.reduce((best, next) => (distance(next, pan) < distance(best, pan) ? next : best));
}

// Spots on this grid line up and leave room for connections between them.
const TIDY_COLUMNS = 9;
const TIDY_ROWS = 8;
const isTidy = ({ column, row }: Position) => (column - 1) % TIDY_COLUMNS === 0 && (row - 1) % TIDY_ROWS === 0;

/** A free spot in the clear area, tidy if possible and then close to `near`. If there is none, the nearest one outside. */
export function freeSpot(layout: Layout, near: Position, pan: Pan, area: Area): Position {
  // Roughly the spots at the top left and bottom right of the clear area.
  const start = { x: area.x + LINE_GAP - TOY_AREA.x, y: area.y + LINE_GAP - TOY_AREA.y };
  const spare = { x: area.width - 2 * LINE_GAP - TOY_AREA.width, y: area.height - 2 * LINE_GAP - TOY_AREA.height };
  const first = cellNear(start, pan);
  const last = cellNear({ x: start.x + spare.x, y: start.y + spare.y }, pan);
  const slide = (spot: Position) => distance(reveal(spot, pan, area), pan);
  const fromNear = (spot: Position) => Math.hypot(spot.column - near.column, spot.row - near.row);

  // Looks further out until something fits and nothing beyond could be nearer. The mat has no
  // edges, so something will.
  for (let beyond = 0; ; beyond++) {
    const spots: Position[] = [];
    for (let row = first.row - beyond; row <= last.row + beyond; row++) {
      for (let column = first.column - beyond; column <= last.column + beyond; column++) {
        if (fits(layout, { column, row })) spots.push({ column, row });
      }
    }
    const [best] = spots.sort(
      (a, b) => slide(a) - slide(b) || Number(isTidy(b)) - Number(isTidy(a)) || fromNear(a) - fromNear(b),
    );
    if (best && slide(best) <= (beyond + 0.5) * MAT_CELL) return best;
  }
}
