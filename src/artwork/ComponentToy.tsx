import type { ReactNode } from "react";
import type { Component, LoadState } from "../engine/simulate";
import { TOY_SIZE } from "./measures";
import { outline } from "./strokes";

/*
 * Component artwork shared by the Simulator and the videos (ADR-0001).
 * Draws inside any <svg>, needs only tokens.css, and holds no state or motion.
 */

export const stateLabels: Record<LoadState, string> = {
  calm: "Calm",
  busy: "Busy",
  overloaded: "Overloaded",
  failing: "Dropping requests",
};

const bodies: Record<Component["kind"], { faceY: number; shape: ReactNode; details?: ReactNode }> = {
  client: {
    faceY: 42,
    shape: (
      <>
        <path d="M34 92h28M48 76v16" />
        <rect x="4" y="14" width="88" height="62" rx="14" />
      </>
    ),
  },
  server: {
    faceY: 36,
    shape: <rect x="8" y="4" width="80" height="88" rx="20" />,
    details: <path d="M22 76h22M72 76h.01" />,
  },
  "load-balancer": {
    faceY: 50,
    shape: <path d="M48 4 90 38a10 10 0 0 1 2 12L74 86a10 10 0 0 1-9 6H31a10 10 0 0 1-9-6L4 50a10 10 0 0 1 2-12Z" />,
  },
  cache: {
    faceY: 46,
    shape: <path d="M28 4h40l24 24v40L68 92H28L4 68V28Z" />,
  },
  database: {
    faceY: 58,
    shape: (
      <>
        <path d="M8 20v56c0 9 18 16 40 16s40-7 40-16V20" />
        <ellipse cx="48" cy="20" rx="40" ry="16" />
      </>
    ),
  },
  queue: {
    faceY: 47,
    shape: <rect x="2" y="20" width="92" height="58" rx="29" />,
  },
  // Wears a hard hat.
  worker: {
    faceY: 62,
    shape: (
      <>
        <path d="M14 38h68v34a20 20 0 0 1-20 20H34a20 20 0 0 1-20-20Z" />
        <path d="M20 36a28 28 0 0 1 56 0Z" />
        <rect x="6" y="32" width="84" height="12" rx="6" />
      </>
    ),
    details: <path d="M48 8v12" />,
  },
};

export interface ComponentToyProps {
  kind: Component["kind"];
  name?: string;
  x: number;
  y: number;
  state?: LoadState;
  /** Share of capacity in use. Leave out to draw no gauge or state label. */
  load?: number;
  /** Held up off the mat, as while dragging. */
  lifted?: boolean;
}

export function ComponentToy({ kind, name, x, y, state = "calm", load, lifted = false }: ComponentToyProps) {
  const { shape, details, faceY } = bodies[kind];
  return (
    <g transform={`translate(${x} ${y})`}>
      <g style={{ transform: lifted ? "translateY(calc(var(--edge-rest) - var(--edge-lifted)))" : undefined }}>
        <g style={{ ...outline, fill: "var(--color-outline)", transform: `translateY(var(--edge-${lifted ? "lifted" : "rest"}))` }}>
          {shape}
        </g>
        <g style={{ ...outline, fill: `var(--component-${kind})` }}>{shape}</g>
        <g style={{ ...outline, fill: "none" }}>{details}</g>
        <Face state={state} y={faceY} />
      </g>
      {name && <Label y={118}>{name}</Label>}
      {load !== undefined && (
        <>
          <Gauge state={state} load={load} />
          <Label y={162}>{stateLabels[state]}</Label>
        </>
      )}
    </g>
  );
}

function Label({ y, children }: { y: number; children: string }) {
  return (
    <text
      x={TOY_SIZE / 2}
      y={y}
      textAnchor="middle"
      style={{ font: "var(--weight-strong) var(--text-md) var(--font-display)", fill: "var(--color-ink)" }}
    >
      {children}
    </text>
  );
}

function Gauge({ state, load }: { state: LoadState; load: number }) {
  return (
    <>
      <rect x="8" y="126" width="80" height="14" rx="7" style={{ ...outline, fill: "var(--color-page)" }} />
      <rect x="9.5" y="127.5" width={77 * Math.min(load, 1)} height="11" rx="5.5" style={{ fill: `var(--state-${state})` }} />
    </>
  );
}

function Face({ state, y }: { state: LoadState; y: number }) {
  const mouths: Record<LoadState, ReactNode> = {
    calm: <path d="M40 10q8 8 16 0" />,
    busy: <path d="M41 13h14" />,
    overloaded: <ellipse cx="48" cy="15" rx="5" ry="6" style={{ fill: "var(--color-outline)" }} />,
    failing: <path d="M39 16q4-6 9 0t9 0" />,
  };
  return (
    <g transform={`translate(0 ${y})`} style={{ ...outline, fill: "none" }}>
      {state === "failing" ? (
        <path d="m31-4 8 8m0-8-8 8m26-8 8 8m0-8-8 8" />
      ) : (
        <g style={{ fill: "var(--color-outline)", stroke: "none" }}>
          <circle cx="35" cy="0" r="4" />
          <circle cx="61" cy="0" r="4" />
        </g>
      )}
      {mouths[state]}
      {(state === "busy" || state === "overloaded") && <SweatDrop x={76} y={-16} />}
      {state === "overloaded" && <SweatDrop x={20} y={-12} />}
    </g>
  );
}

function SweatDrop({ x, y }: { x: number; y: number }) {
  return (
    <path
      d={`M${x} ${y}c5 7 5 11 0 11s-5-4 0-11Z`}
      style={{ fill: "var(--color-sweat)", strokeWidth: "var(--stroke-control)" }}
    />
  );
}
