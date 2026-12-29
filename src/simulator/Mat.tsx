import { useRef, useState, type PointerEvent, type Ref } from "react";
import { LINE_GAP, MAT_CELL, TOY_AREA } from "../artwork/measures";
import { ConnectionLine } from "../artwork/Requests";
import { SNAPSHOTS_PER_SECOND, type Snapshot } from "../engine/simulate";
import type { Layout, Position } from "./layout";
import { MatToy, type ToyActions } from "./MatToy";
import { FallingRequests, linesOf, MovingRequests } from "./Traffic";
import type { useView } from "./useView";
import { CLICK_WOBBLE, type Point } from "./view";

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
    // On a Mac, Control and a click open a menu.
    if (event.button !== 0 || event.ctrlKey || !event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pressed.current = { start: { x: event.clientX, y: event.clientY }, pan, moved: false };
  }

  function handlePointerMove(event: PointerEvent) {
    const press = pressed.current;
    if (!press || !event.isPrimary) return;
    // The release can go unheard, for example when a menu opens.
    if (event.buttons === 0) {
      pressed.current = undefined;
      return;
    }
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
  const lines = linesOf(layout.design, corner);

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
          {now && <MovingRequests design={layout.design} snapshots={snapshots} elapsed={elapsed} lines={lines} />}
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
          {now && <FallingRequests design={layout.design} snapshots={snapshots} elapsed={elapsed} cornerOf={corner} />}
        </g>
      </svg>
    </div>
  );
}
