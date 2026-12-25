import { ComponentToy, stateLabels } from "../artwork/ComponentToy";
import { FALL_SECONDS, LINE_GAP, MAT_CELL, TOY_SIZE, TRAVEL_SECONDS } from "../artwork/measures";
import { ConnectionLine, DroppedRequest, RequestBead } from "../artwork/Requests";
import { SNAPSHOTS_PER_SECOND, type Design, type Snapshot } from "../engine/simulate";
import { beadAges } from "./beads";
import type { Scenario } from "./scenario";

const WIDTH = 36 * MAT_CELL;
const HEIGHT = 12 * MAT_CELL;
const FALL_DISTANCE = 4 * MAT_CELL;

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
    now ? beadAges(snapshots, count, elapsed - connectionsBefore(scenario.design, id) * TRAVEL_SECONDS, lifetime) : [];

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
      </svg>
    </div>
  );
}

/** How many connections a request crosses to reach a Component, by the longest way. */
function connectionsBefore(design: Design, id: string): number {
  return Math.max(0, ...design.connections.filter((c) => c.to === id).map((c) => 1 + connectionsBefore(design, c.from)));
}
