import { Html5Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useMemo } from "react";
import { ComponentToy } from "../artwork/ComponentToy";
import { MAT_CELL, TOY_SIZE } from "../artwork/measures";
import { ConnectionLine } from "../artwork/Requests";
import { scenes as cachingScenes } from "../content/caching/video/scenes";
import { scenes as queuesScenes } from "../content/queues/video/scenes";
import { scenes as scalingScenes } from "../content/scaling-and-load-balancing/video/scenes";
import { simulate, SNAPSHOTS_PER_SECOND, type Component, type Design, type Snapshot } from "../engine/simulate";
import { FallingRequests, linesOf, MovingRequests } from "../simulator/Traffic";
import { percent, whole } from "../simulator/format";
import { cornerOf } from "../simulator/view";
import { momentAt, type Cue, type LiveNumbers, type Scene } from "./script";

/** The scenes of every Chapter that has a video, by the name of its folder. */
const scenesOf = { "scaling-and-load-balancing": scalingScenes, caching: cachingScenes, queues: queuesScenes };

export type VideoProps = {
  chapter: keyof typeof scenesOf;
  cues: Cue[];
  /** One recording per cue, in the folder served to the renderer. */
  recordings: string[];
};

/** The least the style guide allows, so that two servers fit above the captions. */
const SCALE = 2;

const stagesOf = (scenes: Record<string, Scene>): Record<string, Stage> =>
  Object.fromEntries(
    Object.entries(scenes).map(([id, { design, positions, traffic }]) => {
      const corner = (component: string) => cornerOf(positions[component]!);
      return [id, { design, corner, lines: linesOf(design, corner), snapshots: simulate(design, traffic).snapshots }];
    }),
  );

interface Stage {
  design: Design;
  corner: (component: string) => { x: number; y: number };
  lines: ReturnType<typeof linesOf>;
  snapshots: Snapshot[];
}

/** Runs of the script's designs, paced to fit the narration. */
export function Video({ chapter, cues, recordings }: VideoProps) {
  const stages = useMemo(() => stagesOf(scenesOf[chapter]), [chapter]);
  const { fps, width, height } = useVideoConfig();
  const { scene, numbers, runSecond } = momentAt(cues, useCurrentFrame() / fps);
  const { design, corner, lines, snapshots } = stages[scene]!;
  const now = snapshots[Math.floor(runSecond * SNAPSHOTS_PER_SECOND)]!;
  const moment = { design, snapshots, elapsed: runSecond };

  return (
    <>
      <div className="play-mat" style={{ zoom: SCALE, borderRadius: 0 }}>
        <svg width={width / SCALE} height={height / SCALE} style={{ display: "block" }}>
          {lines.map(({ key, from, to }) => (
            <ConnectionLine key={key} from={from} to={to} />
          ))}
          <MovingRequests {...moment} lines={lines} />
          {design.components.map((component) => {
            const { id, kind, name } = component;
            const measured = kind === "client" ? undefined : now.components[id];
            const { x, y } = corner(id);
            return (
              <g key={id}>
                <ComponentToy x={x} y={y} kind={kind} name={name} state={measured?.state} load={measured?.load} />
                {numbers[id] && <NumberAbove x={x} y={y}>{reading(numbers[id], component, now)}</NumberAbove>}
              </g>
            );
          })}
          <FallingRequests {...moment} cornerOf={corner} />
        </svg>
      </div>
      {cues.map(({ start }, i) => (
        <Sequence key={recordings[i]} from={Math.round(start * fps)}>
          <Html5Audio src={staticFile(recordings[i]!)} />
        </Sequence>
      ))}
    </>
  );
}

function reading(number: LiveNumbers[string], component: Component, now: Snapshot): string {
  const { load, waiting, dropped, hitRate = 0 } = now.components[component.id]!;
  switch (number) {
    case "traffic":
      return `${roundToTen(component.kind === "client" ? now.requestsPerSecond : load * component.capacity)} per second`;
    case "waiting":
      return `${roundToTen(waiting)} waiting`;
    case "dropped":
      return `${roundToTen(dropped)} dropped`;
    case "hit rate":
      return `${percent(Math.round(hitRate * 100) / 100)} hits`;
    case "job time":
      return `${whole(now.jobSeconds)} s to finish a job`;
    case "response time":
      // Exact while it's short, where rounding would hide the few milliseconds a load balancer adds.
      return `${now.responseTimeMs < 100 ? whole(now.responseTimeMs) : roundToTen(now.responseTimeMs)} ms to answer`;
  }
}

/** A live number above a Component, whose top left corner is at `x` and `y`. */
function NumberAbove({ x, y, children }: { x: number; y: number; children: string }) {
  return (
    <text
      x={x + TOY_SIZE / 2}
      y={y - MAT_CELL / 2}
      textAnchor="middle"
      style={{ font: "var(--weight-strong) var(--text-md) var(--font-display)", fill: "var(--color-ink)", fontVariantNumeric: "tabular-nums" }}
    >
      {children}
    </text>
  );
}

/** Steadier to read than a number whose last digit changes ten times a second. */
const roundToTen = (value: number) => whole(Math.round(value / 10) * 10);
