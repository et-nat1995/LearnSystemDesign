import { FALL_SECONDS, LINE_GAP, MAT_CELL, TOY_SIZE, TRAVEL_SECONDS } from "../artwork/measures";
import { DroppedRequest, RequestBead } from "../artwork/Requests";
import type { Design, Snapshot } from "../engine/simulate";
import { beadAges } from "./beads";
import type { Point } from "./view";

/* The requests moving through a design during a run, shared by the mat and the videos. */

const FALL_DISTANCE = 4 * MAT_CELL;

/** Where a Component's top left corner is. */
type CornerOf = (id: string) => Point;

export interface Line {
  key: string;
  source: string;
  from: Point;
  to: Point;
  /** Requests that have travelled along it. */
  passed: (snapshot: Snapshot) => number;
}

/** Where each connection starts and ends, in design order. */
export function linesOf({ connections }: Design, cornerOf: CornerOf): Line[] {
  return connections.map(({ from, to }, i) => {
    const start = cornerOf(from);
    const end = cornerOf(to);
    return {
      key: `${from}-${to}`,
      source: from,
      from: { x: start.x + TOY_SIZE + LINE_GAP, y: start.y + TOY_SIZE / 2 },
      to: { x: end.x - LINE_GAP, y: end.y + TOY_SIZE / 2 },
      passed: (snapshot) => snapshot.passed[i]!,
    };
  });
}

interface MomentProps {
  design: Design;
  snapshots: Snapshot[];
  /** Seconds since the run began. */
  elapsed: number;
}

export function MovingRequests({ design, snapshots, elapsed, lines }: MomentProps & { lines: Line[] }) {
  return (
    <g className="moving-requests">
      {lines.map(({ key, source, from, to, passed }) =>
        beadAges(snapshots, passed, elapsed - travelBefore(design, source), TRAVEL_SECONDS).map((age) => {
          const progress = age / TRAVEL_SECONDS;
          return (
            <RequestBead
              key={`${key}-${(elapsed - age).toFixed(4)}`}
              x={from.x + (to.x - from.x) * progress}
              y={from.y + (to.y - from.y) * progress}
            />
          );
        }),
      )}
    </g>
  );
}

export function FallingRequests({ design, snapshots, elapsed, cornerOf }: MomentProps & { cornerOf: CornerOf }) {
  return (
    <g className="moving-requests">
      {design.components.map(({ id }) =>
        beadAges(snapshots, (s) => s.components[id]!.dropped, elapsed - travelBefore(design, id), FALL_SECONDS).map((age) => {
          const { x, y } = cornerOf(id);
          const fallen = (age / FALL_SECONDS) ** 2;
          return (
            <DroppedRequest
              key={`${id}-${(elapsed - age).toFixed(4)}`}
              x={x - LINE_GAP * 2}
              y={y + TOY_SIZE / 2 + fallen * FALL_DISTANCE}
            />
          );
        }),
      )}
    </g>
  );
}

/**
 * Seconds a bead takes to reach a Component. The engine moves traffic
 * instantly, so what happens at a Component is drawn this much later, once
 * the beads that caused it get there.
 */
const travelBefore = (design: Design, id: string) => connectionsBefore(design, id) * TRAVEL_SECONDS;

/** How many connections a request crosses to reach a Component, by the longest way. */
function connectionsBefore(design: Design, id: string): number {
  return Math.max(0, ...design.connections.filter((c) => c.to === id).map((c) => 1 + connectionsBefore(design, c.from)));
}
