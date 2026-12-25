import { describe, expect, it } from "vitest";
import type { Layout, Position } from "./layout";
import { cellNear, centre, cornerOf, freeSpot, limitPan, reveal, type Area } from "./view";

// At rest, a Component at column 0, row 0 covers x from -20 to 116 and y from
// -12 to 170, labels included. A clear one is 8 pixels or more from the edge.
const area: Area = { x: 0, y: 0, width: 500, height: 300 };
const rest = { x: 0, y: 0 };
const at = (column: number, row: number): Position => ({ column, row });

describe("points and cells", () => {
  it("finds the cell nearest to a point on screen", () => {
    expect(cellNear({ x: 48, y: 24 }, rest)).toEqual(at(2, 1));
    expect(cellNear({ x: 59, y: 37 }, rest)).toEqual(at(2, 2));
  });

  it("finds a different cell once the mat is panned", () => {
    expect(cellNear({ x: 48, y: 24 }, { x: 100, y: -48 })).toEqual(at(-2, 3));
  });

  it("finds where a cell is on screen", () => {
    expect(cornerOf(at(-2, 3), { x: 100, y: -48 })).toEqual({ x: 52, y: 24 });
  });
});

describe("centring a design", () => {
  it("puts the middle of the design in the middle of the clear area", () => {
    expect(centre([at(0, 0)], area)).toEqual({ x: 202, y: 71 });
    expect(centre([at(0, 0), at(10, 0)], area)).toEqual({ x: 82, y: 71 });
  });

  it("allows for a clear area that is only part of the mat", () => {
    expect(centre([at(0, 0)], { x: 100, y: 50, width: 500, height: 300 })).toEqual({ x: 302, y: 121 });
  });
});

describe("sliding a component into view", () => {
  it("stays put when the component is already clear", () => {
    expect(reveal(at(2, 2), rest, area)).toEqual(rest);
  });

  it("slides only as far as it has to", () => {
    expect(reveal(at(0, 0), rest, area)).toEqual({ x: 28, y: 20 });
    expect(reveal(at(20, 2), rest, area)).toEqual({ x: -104, y: 0 });
    expect(reveal(at(2, 10), rest, area)).toEqual({ x: 0, y: -118 });
  });

  it("slides out from behind whatever covers the rest of the mat", () => {
    expect(reveal(at(2, 2), rest, { x: 100, y: 0, width: 400, height: 300 })).toEqual({ x: 80, y: 0 });
  });
});

describe("limiting the pan", () => {
  it("allows any pan that leaves a component clear", () => {
    expect(limitPan({ x: 300, y: 50 }, [at(2, 2)], area)).toEqual({ x: 300, y: 50 });
    expect(limitPan({ x: -400, y: 0 }, [at(2, 2), at(20, 2)], area)).toEqual({ x: -400, y: 0 });
  });

  it("stops where the last component would leave the clear area", () => {
    expect(limitPan({ x: 900, y: 0 }, [at(2, 2)], area)).toEqual({ x: 328, y: 0 });
    expect(limitPan({ x: 900, y: 0 }, [at(2, 2), at(-10, 2)], area)).toEqual({ x: 616, y: 0 });
  });
});

describe("choosing a free spot", () => {
  const layout = (...spots: Position[]): Layout => ({
    design: {
      components: spots.map((_, i) => ({ id: `${i}`, kind: "client", name: `${i}` })),
      connections: [],
    },
    positions: Object.fromEntries(spots.map((spot, i) => [i, spot])),
  });
  const isClear = (spot: Position, pan = rest) => expect(reveal(spot, pan, area)).toEqual(pan);

  it("chooses one in the clear area, close to the one given and lined up for connections", () => {
    expect(freeSpot(layout(at(1, 1)), at(1, 1), rest, area)).toEqual(at(10, 1));
  });

  it("chooses one that isn't lined up when that is all there is room for", () => {
    const spot = freeSpot(layout(at(7, 1)), at(7, 1), rest, area);
    isClear(spot);
    expect(spot).toEqual(at(13, 1));
  });

  it("chooses one in the clear area after panning away from the design", () => {
    const pan = { x: -2400, y: -1200 };
    isClear(freeSpot(layout(at(2, 2)), at(2, 2), pan, area), pan);
  });

  it("chooses the nearest one outside when the clear area is full", () => {
    // The clear area has room for columns 2 to 15. These leave no gap of six columns.
    const spot = freeSpot(layout(at(1, 1), at(7, 1), at(13, 1)), at(7, 1), rest, area);
    expect(spot).toEqual(at(19, 1));
    expect(freeSpot(layout(at(4, 1), at(10, 1), at(16, 1)), at(16, 1), rest, area)).toEqual(at(-2, 1));
  });

  it("prefers a short slide one way to a long one both ways", () => {
    // Only column 0, row 0 is clear. Column 6, row 6 is free, but further than column 8, row 0.
    const small: Area = { x: 0, y: 0, width: 160, height: 206 };
    const spots = layout(at(2, -2), at(-6, -2), at(0, 7));
    expect(freeSpot(spots, at(0, 0), { x: 32, y: 24 }, small)).toEqual(at(8, 0));
  });
});
