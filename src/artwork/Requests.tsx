import { outline } from "./strokes";

/* Connections and the requests on them, shared like ComponentToy. */

interface Point {
  x: number;
  y: number;
}

export function ConnectionLine({ from, to }: { from: Point; to: Point }) {
  const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
  return (
    <g style={{ stroke: "var(--color-ink)", strokeWidth: "var(--stroke-toy)", strokeLinejoin: "round" }}>
      <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
      <path
        d="M-12-6 0 0l-12 6Z"
        transform={`translate(${to.x} ${to.y}) rotate(${angle})`}
        style={{ fill: "var(--color-ink)" }}
      />
    </g>
  );
}

export function RequestBead({ x, y }: Point) {
  return (
    <circle
      data-testid="bead"
      cx={x}
      cy={y}
      r="7"
      style={{ ...outline, fill: "var(--accent)", strokeWidth: "var(--stroke-control)" }}
    />
  );
}

/** A dropped request, for use as it falls off the line. */
export function DroppedRequest({ x, y }: Point) {
  return (
    <path
      d="m-6-6 12 12m0-12-12 12"
      transform={`translate(${x} ${y})`}
      style={{ ...outline, stroke: "var(--color-ink)", fill: "none" }}
    />
  );
}
