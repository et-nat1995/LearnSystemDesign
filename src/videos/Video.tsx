import { Html5Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ComponentToy } from "../artwork/ComponentToy";
import { MAT_CELL, TOY_SIZE } from "../artwork/measures";
import { ConnectionLine } from "../artwork/Requests";
import { warmUp } from "../content/scaling-and-load-balancing/warm-up";
import { simulate, SNAPSHOTS_PER_SECOND } from "../engine/simulate";
import { FallingRequests, linesOf, MovingRequests } from "../simulator/Traffic";
import { whole } from "../simulator/format";
import { runSecondAt, type Cue } from "./script";

export type VideoProps = {
  cues: Cue[];
  /** One recording per cue, in the folder served to the renderer. */
  recordings: string[];
};

/** Within the guide's 2 to 3 times, and enough for labels of at least 40px. */
const SCALE = 2.5;
const { design, traffic } = warmUp;
const { snapshots } = simulate(design, traffic);

// In whole cells. The row leaves the bottom of the frame clear for captions.
const positions: Record<string, { column: number; row: number }> = {
  clients: { column: 3, row: 5 },
  server: { column: 14, row: 5 },
  database: { column: 25, row: 5 },
};
const cornerOf = (id: string) => ({ x: positions[id]!.column * MAT_CELL, y: positions[id]!.row * MAT_CELL });
const lines = linesOf(design, cornerOf);

/** The Warm-up's run, paced to fit the narration. */
export function Video({ cues, recordings }: VideoProps) {
  const { fps, width, height } = useVideoConfig();
  const elapsed = runSecondAt(cues, useCurrentFrame() / fps, traffic.seconds);
  const now = snapshots[Math.min(Math.floor(elapsed * SNAPSHOTS_PER_SECOND), snapshots.length - 1)]!;
  const moment = { design, snapshots, elapsed };

  return (
    <>
      <div className="play-mat" style={{ zoom: SCALE, borderRadius: 0 }}>
        <svg width={width / SCALE} height={height / SCALE} style={{ display: "block" }}>
          {lines.map(({ key, from, to }) => (
            <ConnectionLine key={key} from={from} to={to} />
          ))}
          <MovingRequests {...moment} lines={lines} />
          {design.components.map(({ id, kind, name }) => {
            const measured = kind === "client" ? undefined : now.components[id];
            return <ComponentToy key={id} {...cornerOf(id)} kind={kind} name={name} state={measured?.state} load={measured?.load} />;
          })}
          <FallingRequests {...moment} cornerOf={cornerOf} />
          <Reading above="clients">{`${roundToTen(now.requestsPerSecond)} per second`}</Reading>
          <Reading above="server">{`${roundToTen(now.components.server!.waiting)} waiting`}</Reading>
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

function Reading({ above, children }: { above: string; children: string }) {
  const { x, y } = cornerOf(above);
  return (
    <text
      x={x + TOY_SIZE / 2}
      y={y - MAT_CELL}
      textAnchor="middle"
      style={{ font: "var(--weight-strong) var(--text-md) var(--font-display)", fill: "var(--color-ink)", fontVariantNumeric: "tabular-nums" }}
    >
      {children}
    </text>
  );
}

/** Steadier to read than a number whose last digit changes ten times a second. */
const roundToTen = (value: number) => whole(Math.round(value / 10) * 10);
