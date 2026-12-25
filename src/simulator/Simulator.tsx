import { useMemo, useRef } from "react";
import { designProblem } from "../engine/rules";
import { simulate, SNAPSHOTS_PER_SECOND, totalCost } from "../engine/simulate";
import { REQUESTS_PER_BEAD } from "./beads";
import { describeEnd, describeMoment } from "./describeRun";
import { dollars, whole } from "./format";
import { Inspector } from "./Inspector";
import { Mat } from "./Mat";
import type { Scenario } from "./scenario";
import { Tray } from "./Tray";
import { useDesignEditor } from "./useDesignEditor";
import { usePlayback } from "./usePlayback";
import { useSpare } from "./useSpare";
import "./simulator.css";

export function Simulator({ scenario }: { scenario: Scenario }) {
  const { traffic } = scenario;
  const matRef = useRef<HTMLDivElement>(null);
  const groundRef = useRef<HTMLDivElement>(null);
  const spare = useSpare(groundRef);
  const playback = usePlayback(traffic.seconds);
  const editor = useDesignEditor(scenario, playback, matRef, spare);
  const { elapsed, status, play, pause, reset } = playback;
  const { layout, selected, notice } = editor;
  const { design } = layout;

  const { problem, snapshots } = useMemo(() => {
    const problem = designProblem(design);
    return { problem, snapshots: problem ? [] : simulate(design, traffic).snapshots };
  }, [design, traffic]);

  const current =
    status === "ready" ? undefined : Math.min(Math.floor(elapsed * SNAPSHOTS_PER_SECOND), snapshots.length - 1);
  const now = current === undefined ? undefined : snapshots[current];

  let message = [notice, problem].filter(Boolean).join(" ") || scenario.intro;
  if (now && !notice) message = status === "finished" ? describeEnd(design, now) : describeMoment(design, now);

  return (
    <section className="simulator" aria-label="Simulator" onKeyDown={editor.handleKeyDown}>
      <div className="readouts">
        <Readout label="Traffic" value={now && `${whole(now.requestsPerSecond)} per second`} />
        <Readout label="Response time" value={now && `${whole(now.responseTimeMs)} ms`} />
        <Readout label="Errors" value={now && `${whole(now.errorRate * 100)}%`} />
        <Readout label="Total cost" value={dollars(totalCost(design))} />
      </div>
      <div className="workbench">
        <Tray parts={scenario.parts} canUndo={editor.canUndo} onAdd={editor.addPart} onUndo={editor.undoLast} />
        <Mat
          ref={matRef}
          groundRef={groundRef}
          spare={spare}
          layout={layout}
          selectedId={selected?.id}
          snapshots={snapshots}
          current={current}
          elapsed={elapsed}
          onChoose={editor.choose}
          onMove={editor.moveTo}
          onStep={editor.step}
          onStartConnect={editor.startConnecting}
          onRemove={editor.removeComponent}
        />
        <Inspector
          design={design}
          component={selected}
          now={now}
          connecting={editor.connecting}
          onConnect={editor.startConnecting}
          onCancelConnect={editor.cancelConnecting}
          onDisconnect={editor.removeConnection}
          onRemove={editor.removeComponent}
        />
      </div>
      <p className="mat-key moving-requests">Each bead stands for {REQUESTS_PER_BEAD} requests.</p>
      <p className="run-message" role="status">
        {message}
      </p>
      <div className="run-controls">
        {status === "running" ? (
          <button className="button button-main" onClick={pause}>
            Pause
          </button>
        ) : (
          <button
            className="button button-main"
            aria-disabled={problem !== undefined}
            onClick={() => {
              if (problem) return;
              editor.cancelConnecting();
              play();
            }}
          >
            {{ ready: "Run traffic", paused: "Resume", finished: "Run again" }[status]}
          </button>
        )}
        <button
          className="button"
          onClick={() => {
            editor.cancelConnecting();
            reset();
          }}
        >
          Reset
        </button>
      </div>
    </section>
  );
}

function Readout({ label, value }: { label: string; value: string | undefined }) {
  return (
    <div className="readout" role="group" aria-label={label}>
      <span className="readout-label">{label}</span>
      <span className="readout-value">{value ?? "–"}</span>
    </div>
  );
}
