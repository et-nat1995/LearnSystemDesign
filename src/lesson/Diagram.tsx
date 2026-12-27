import { ComponentToy } from "../artwork/ComponentToy";
import { LINE_GAP, TOY_SIZE } from "../artwork/measures";
import { ConnectionLine } from "../artwork/Requests";
import type { Component, LoadState } from "../engine/simulate";

export interface DiagramToy {
  kind: Component["kind"];
  name: string;
  state?: LoadState;
  /** Share of capacity in use. Leave out to draw no gauge or state label. */
  load?: number;
}

interface DiagramProps {
  /** Groups of Components in the order requests reach them. Each one connects to all of the next group. */
  groups: DiagramToy[][];
  /** Says what the picture shows, for Learners who can't see it. */
  description: string;
  caption: string;
}

// Distances between the same corner of neighbouring toys, and the room their labels need.
const ACROSS = 152;
const BESIDE = 140;
const SIDE_ROOM = 20;
const LABELLED_HEIGHT = TOY_SIZE + 72;
const ROW_GAP = 40;

/**
 * A still picture of a design, or of some Components side by side. A design
 * runs across where there is room, and down where there isn't, so that its
 * labels stay readable.
 */
export function Diagram({ groups, description, caption }: DiagramProps) {
  return (
    <figure className="diagram">
      <div className="diagram-frame">
        {groups.length > 1 && <Drawing groups={groups} description={description} direction="across" />}
        <Drawing groups={groups} description={description} direction={groups.length > 1 ? "down" : "row"} />
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

interface DrawingProps extends Pick<DiagramProps, "groups" | "description"> {
  direction: "across" | "down" | "row";
}

function Drawing({ groups, description, direction }: DrawingProps) {
  const across = direction === "across";
  const most = Math.max(...groups.map((group) => group.length));
  const rowHeight = LABELLED_HEIGHT + ROW_GAP;
  const width = SIDE_ROOM * 2 + TOY_SIZE + (across ? (groups.length - 1) * ACROSS : (most - 1) * BESIDE);
  const height = LINE_GAP + (across ? most : groups.length) * rowHeight - ROW_GAP;

  const placed = groups.map((group, step) =>
    group.map((toy, i) => {
      const fromMiddle = i - (group.length - 1) / 2;
      const middle = (most - 1) / 2 + fromMiddle;
      return across
        ? { toy, x: SIDE_ROOM + step * ACROSS, y: middle * rowHeight }
        : { toy, x: SIDE_ROOM + middle * BESIDE, y: step * rowHeight };
    }),
  );

  return (
    <svg
      className={`diagram-${direction}`}
      role="img"
      aria-label={description}
      viewBox={`0 ${-LINE_GAP / 2} ${width} ${height}`}
      style={{ maxWidth: width }}
    >
      {placed.flatMap((group, step) =>
        group.flatMap((a) =>
          (placed[step + 1] ?? []).map((b) => (
            <ConnectionLine
              key={`${a.toy.name} ${b.toy.name}`}
              from={across ? { x: a.x + TOY_SIZE + LINE_GAP, y: a.y + TOY_SIZE / 2 } : { x: a.x + TOY_SIZE / 2, y: a.y + bottomOf(a.toy) }}
              to={across ? { x: b.x - LINE_GAP, y: b.y + TOY_SIZE / 2 } : { x: b.x + TOY_SIZE / 2, y: b.y - LINE_GAP }}
            />
          )),
        ),
      )}
      {placed.flat().map(({ toy, x, y }) => (
        <ComponentToy key={toy.name} {...toy} x={x} y={y} />
      ))}
    </svg>
  );
}

/** Where a line can leave the underside of a toy without crossing its labels. */
const bottomOf = ({ load }: DiagramToy) => (load === undefined ? TOY_SIZE + 32 : LABELLED_HEIGHT);
