import { useRef, useState, type PointerEvent, type Ref } from "react";
import { FALL_SECONDS, LINE_GAP, MAT_CELL, TOY_AREA, TOY_SIZE, TRAVEL_SECONDS } from "../artwork/measures";
import { ConnectionLine, DroppedRequest, RequestBead } from "../artwork/Requests";
import { SNAPSHOTS_PER_SECOND, type Design, type Snapshot } from "../engine/simulate";
import { beadAges } from "./beads";
import type { Layout, Position } from "./layout";
import { MatToy, type ToyActions } from "./MatToy";
import type { useView } from "./useView";
import type { Point } from "./view";

const FALL_DISTANCE = 4 * MAT_CELL;
/** How many pixels a press can wobble and still be a click. */
const CLICK_WOBBLE = 4;

interface MatProps extends ToyActions {
  ref: Ref<HTMLDivElement>;
  view: ReturnType<typeof useView>;
  layout: Layout;
  selectedId: string | undefined;
  snapshots: Snapshot[];
  /** Index of the moment to show, or undefined before a run. */
  current: number | undefined;
  elapsed: number;
  onMove: (id: string, position: Position) => void;
  /** Called for a click on an empty spot. */
  onDismiss: () => void;
}

/** Draws a design and the traffic on it at one moment of a run, and lets it be rearranged. */
export function Mat(props: MatProps) {
  const { ref, view, layout, selectedId, snapshots, current, elapsed, onMove, onDismiss, ...toyActions } = props;
  const { components, connections } = layout.design;
  const [drag, setDrag] = useState<{ id: string; position: Position }>();
  // An undo can remove a Component while it is held.
  if (drag && !layout.positions[drag.id]) setDrag(undefined);
  /** A press on an empty spot: where it started, and where the mat was panned to. */
  const pressed = useRef<{ start: Point; pan: Point; moved: boolean }>(undefined);
  const { pan } = view;

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pressed.current = { start: { x: event.clientX, y: event.clientY }, pan, moved: false };
  }

  function handlePointerMove(event: PointerEvent) {
    const press = pressed.current;
    if (!press || !event.isPrimary) return;
    const x = event.clientX - press.start.x;
    const y = event.clientY - press.start.y;
    press.moved ||= Math.hypot(x, y) > CLICK_WOBBLE;
    if (press.moved) view.panTo({ x: press.pan.x + x, y: press.pan.y + y });
  }

  function handlePointerUp(event: PointerEvent) {
    if (!event.isPrimary) return;
    if (pressed.current && !pressed.current.moved) onDismiss();
    pressed.current = undefined;
  }

  const positionOf = (id: string) => (drag?.id === id ? drag.position : layout.positions[id]!);
  const now = current === undefined ? undefined : snapshots[current];
  const corner = (id: string) => {
    const { column, row } = positionOf(id);
    return { x: column * MAT_CELL, y: row * MAT_CELL };
  };
  const lines = connections.map(({ from, to }, i) => {
    const start = corner(from);
    const end = corner(to);
    return {
      key: `${from}-${to}`,
      source: from,
      from: { x: start.x + TOY_SIZE + LINE_GAP, y: start.y + TOY_SIZE / 2 },
      to: { x: end.x - LINE_GAP, y: end.y + TOY_SIZE / 2 },
      passed: (snapshot: Snapshot) => snapshot.passed[i]!,
    };
  });
  // The engine moves traffic instantly. Beads take time to travel, so what
  // happens at a Component is drawn once the beads that caused it get there.
  const ages = (id: string, count: (snapshot: Snapshot) => number, lifetime: number) =>
    now ? beadAges(snapshots, count, elapsed - connectionsBefore(layout.design, id) * TRAVEL_SECONDS, lifetime) : [];

  return (
    <div
      className={`mat play-mat ${view.sliding ? "mat-sliding" : ""}`}
      ref={ref}
      tabIndex={-1}
      style={{ backgroundPosition: `${pan.x}px ${pan.y}px` }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => (pressed.current = undefined)}
    >
      <svg role="group" aria-label="Design">
        <g className="mat-design" style={{ transform: `translate(${pan.x}px, ${pan.y}px)` }}>
          {components.some((c) => c.id === selectedId) && (
            <g transform={`translate(${corner(selectedId!).x} ${corner(selectedId!).y})`}>
              <rect className="mat-selection" {...TOY_AREA} />
            </g>
          )}
          {lines.map((line) => (
            <ConnectionLine key={line.key} from={line.from} to={line.to} />
          ))}
          <g className="moving-requests">
            {lines.map(({ key, source, from, to, passed }) =>
              ages(source, passed, TRAVEL_SECONDS).map((age) => {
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
          {now && current !== undefined && (
            <g className="request-counts">
              {lines.map(({ key, from, to, passed }) => {
                const before = current === 0 ? 0 : passed(snapshots[current - 1]!);
                const rate = Math.round((passed(now) - before) * SNAPSHOTS_PER_SECOND);
                return (
                  <text key={key} x={(from.x + to.x) / 2} y={(from.y + to.y) / 2 - LINE_GAP * 2} textAnchor="middle">
                    {rate} per second
                  </text>
                );
              })}
            </g>
          )}
          {components.map((component) => {
            const { id, kind } = component;
            return (
              <MatToy
                key={id}
                component={component}
                position={positionOf(id)}
                pan={pan}
                onFocus={() => view.slideTo(layout.positions[id]!)}
                measured={kind === "client" ? undefined : now?.components[id]}
                sendsTo={components.filter((c) => connections.some((x) => x.from === id && x.to === c.id)).map((c) => c.name)}
                selected={id === selectedId}
                lifted={id === drag?.id}
                onDrag={(position) => setDrag({ id, position })}
                onDrop={(position) => {
                  onMove(id, position);
                  setDrag(undefined);
                }}
                onDragCancel={() => setDrag(undefined)}
                {...toyActions}
              />
            );
          })}
          <g className="moving-requests">
            {components.map(({ id }) =>
              ages(id, (snapshot) => snapshot.components[id]!.dropped, FALL_SECONDS).map((age) => {
                const { x, y } = corner(id);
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
        </g>
      </svg>
    </div>
  );
}

/** How many connections a request crosses to reach a Component, by the longest way. */
function connectionsBefore(design: Design, id: string): number {
  return Math.max(0, ...design.connections.filter((c) => c.to === id).map((c) => 1 + connectionsBefore(design, c.from)));
}
