import { ComponentToy } from "../artwork/ComponentToy";
import { LINE_GAP, MAT_CELL, TOY_AREA, TOY_SIZE } from "../artwork/measures";
import { ConnectionLine } from "../artwork/Requests";
import { totalCost, type Component, type Design } from "../engine/simulate";
import { dollars } from "../simulator/format";
import type { Layout } from "../simulator/layout";
import { linesOf } from "../simulator/Traffic";

/** From the top of a toy to just below its name. */
const NAMED_HEIGHT = TOY_SIZE + 32;

/** A still picture of a design, laid out as the Learner left it. */
export function DesignPicture({ layout: { design, positions } }: { layout: Layout }) {
  const corner = (id: string) => ({ x: positions[id]!.column * MAT_CELL, y: positions[id]!.row * MAT_CELL });
  const corners = design.components.map((c) => corner(c.id));
  const left = Math.min(...corners.map((c) => c.x)) + TOY_AREA.x;
  const top = Math.min(...corners.map((c) => c.y)) - LINE_GAP;
  const right = Math.max(...corners.map((c) => c.x)) + TOY_AREA.x + TOY_AREA.width;
  const bottom = Math.max(...corners.map((c) => c.y)) + NAMED_HEIGHT;
  const parts = countParts(design);

  return (
    <figure className="design-picture">
      <svg
        role="img"
        aria-label={`Your design: ${parts}. ${describeConnections(design)}`}
        viewBox={`${left} ${top} ${right - left} ${bottom - top}`}
        style={{ maxWidth: right - left }}
      >
        {linesOf(design, corner).map((line) => (
          <ConnectionLine key={line.key} from={line.from} to={line.to} />
        ))}
        {design.components.map(({ id, kind, name }) => (
          <ComponentToy key={id} kind={kind} name={name} {...corner(id)} />
        ))}
      </svg>
      <figcaption>
        Your design: {parts}, for {dollars(totalCost(design))}.
      </figcaption>
    </figure>
  );
}

const kinds: [Component["kind"], one: string, many: string][] = [
  ["load-balancer", "load balancer", "load balancers"],
  ["server", "server", "servers"],
  ["database", "database", "databases"],
];

/** Such as "1 load balancer, 3 servers and 1 database". */
function countParts({ components }: Design): string {
  const counted = kinds.flatMap(([kind, one, many]) => {
    const count = components.filter((c) => c.kind === kind).length;
    return count > 0 ? [`${count} ${count === 1 ? one : many}`] : [];
  });
  return inList(counted);
}

function describeConnections({ components, connections }: Design): string {
  return components
    .flatMap(({ id, name }) => {
      const receivers = components.filter((c) => connections.some((x) => x.from === id && x.to === c.id));
      return receivers.length > 0 ? [`${name} to ${inList(receivers.map((c) => c.name))}.`] : [];
    })
    .join(" ");
}

const inList = (items: string[]) => new Intl.ListFormat("en-GB").format(items);
