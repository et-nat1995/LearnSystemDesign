import { useEffect, useMemo, useRef } from "react";
import { Stars } from "../artwork/Stars";
import { score, type Challenge, type StarCount } from "../engine/challenge";
import { designProblem } from "../engine/rules";
import { simulate, SNAPSHOTS_PER_SECOND, totalCost } from "../engine/simulate";
import { REQUESTS_PER_BEAD } from "./beads";
import { ChallengeBrief } from "./ChallengeBrief";
import { describeScore } from "./describeChallenge";
import { describeEnd, describeMoment } from "./describeRun";
import { dollars, whole } from "./format";
import { Hints } from "./Hints";
import { Inspector } from "./Inspector";
import { Mat } from "./Mat";
import type { Scenario } from "./scenario";
import { Tray } from "./Tray";
import { useDesignEditor } from "./useDesignEditor";
import { usePlayback } from "./usePlayback";
import { useSpare } from "./useSpare";
import "./simulator.css";

interface SimulatorProps {
  scenario: Scenario;
  /** What to judge finished runs against. Leave out to run without a goal. */
  challenge?: {
    rules: Challenge;
    hints: string[];
    bestStars: StarCount;
    /** Called when a run beats the Challenge, even if an earlier one did better. */
    onStars: (stars: StarCount) => void;
  };
}

export function Simulator({ scenario, challenge }: SimulatorProps) {
  const { traffic } = scenario;
  const matRef = useRef<HTMLDivElement>(null);
  const groundRef = useRef<HTMLDivElement>(null);
  const spare = useSpare(groundRef);
  const playback = usePlayback(traffic.seconds);
  const editor = useDesignEditor(scenario, playback, matRef, spare);
  const { elapsed, status, play, pause, reset } = playback;
  const { layout, selected, notice } = editor;
  const { design } = layout;

  const { problem, run } = useMemo(() => {
    const problem = designProblem(design);
    return { problem, run: problem ? undefined : simulate(design, traffic) };
  }, [design, traffic]);
  const snapshots = run?.snapshots ?? [];

  const current =
    status === "ready" ? undefined : Math.min(Math.floor(elapsed * SNAPSHOTS_PER_SECOND), snapshots.length - 1);
  const now = current === undefined ? undefined : snapshots[current];

  const result = challenge && run && status === "finished" ? score(run, challenge.rules) : undefined;
  const stars = result?.stars ?? 0;
  const onStars = challenge?.onStars;
  useEffect(() => {
    if (stars > 0) onStars?.(stars);
  }, [stars, onStars]);

  let message = [notice, problem].filter(Boolean).join(" ") || scenario.intro;
  if (now && !notice) {
    if (challenge && result) message = describeScore(design, now, result, challenge.rules, challenge.bestStars);
    else message = status === "finished" ? describeEnd(design, now) : describeMoment(design, now);
  }

  return (
    <section className="simulator" aria-label="Simulator" onKeyDown={editor.handleKeyDown}>
      {challenge && (
        <ChallengeBrief
          rules={challenge.rules}
          bestStars={challenge.bestStars}
          traffic={traffic}
          result={result}
        />
      )}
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
        {stars > 0 && !notice && <Stars earned={stars} landing />}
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
      {challenge && <Hints hints={challenge.hints} />}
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
