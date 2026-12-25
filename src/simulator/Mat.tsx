import { ComponentToy, stateLabels, TOY_SIZE } from "../artwork/ComponentToy";
import { ConnectionLine, DroppedRequest, RequestBead } from "../artwork/Requests";
import { SNAPSHOTS_PER_SECOND, type Snapshot } from "../engine/simulate";
import { beadAges } from "./beads";
import type { Scenario } from "./scenario";

const CELL = 24; // --mat-cell
const WIDTH = 36 * CELL;
const HEIGHT = 12 * CELL;
const LINE_GAP = 8;
const TRAVEL_SECONDS = 1.2;
const FALL_SECONDS = 0.7;
const FALL_DISTANCE = 4 * CELL;

interface MatProps {
  scenario: Scenario;
  snapshots: Snapshot[];
  /** Index of the moment to show, or undefined before a run. */
  current: number | undefined;
  elapsed: number;
}

/** Draws a design and the traffic on it at one moment of a run. */
export function Mat({ scenario, snapshots, current, elapsed }: MatProps) {
  const { components, connections } = scenario.design;
  const now = current === undefined ? undefined : snapshots[current];
  const corner = (id: string) => {
    const { column, row } = scenario.positions[id]!;
    return { x: column * CELL, y: row * CELL };
  };
  const lines = connections.map(({ from, to }, i) => {
    const start = corner(from);
    const end = corner(to);
    return {
      key: `${from}-${to}`,
      from: { x: start.x + TOY_SIZE + LINE_GAP, y: start.y + TOY_SIZE / 2 },
      to: { x: end.x - LINE_GAP, y: end.y + TOY_SIZE / 2 },
      passed: (snapshot: Snapshot) => snapshot.passed[i]!,
    };
  });
  const ages = (count: (snapshot: Snapshot) => number, lifetime: number) =>
    now ? beadAges(snapshots, count, elapsed, lifetime) : [];

  const description = components
    .map(({ id, kind, name }) => (now && kind !== "client" ? `${name}: ${stateLabels[now.components[id]!.state]}` : name))
    .join(". ");

  return (
    <div className="mat">
      <svg width={WIDTH} height={HEIGHT} role="img" aria-label={description}>
        {lines.map((line) => (
          <ConnectionLine key={line.key} from={line.from} to={line.to} />
        ))}
        <g className="moving-requests">
          {lines.map(({ key, from, to, passed }) =>
            ages(passed, TRAVEL_SECONDS).map((age) => {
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
          const measured = component.kind === "client" ? undefined : now?.components[component.id];
          return (
            <ComponentToy
              key={component.id}
              kind={component.kind}
              name={component.name}
              state={measured?.state}
              load={measured?.load}
              {...corner(component.id)}
            />
          );
        })}
        <g className="moving-requests">
          {components.map(({ id }) =>
            ages((snapshot) => snapshot.components[id]!.dropped, FALL_SECONDS).map((age) => {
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
      </svg>
    </div>
  );
}
