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
import { GoalPanel } from "./GoalPanel";
import { Hints } from "./Hints";
import { Inspector } from "./Inspector";
import { Mat } from "./Mat";
import type { Layout } from "./layout";
import type { Scenario } from "./scenario";
import { Tray } from "./Tray";
import { useDesignEditor } from "./useDesignEditor";
import { usePlayback } from "./usePlayback";
import "./simulator.css";

interface SimulatorProps {
  scenario: Scenario;
  /** Names this place, so that it finds the Learner's design again when they come back. */
  keepAs: string;
  /** Sets the scene, under the title. */
  note: string;
  /** What to judge finished runs against. Leave out to run without a goal. */
  challenge?: {
    rules: Challenge;
    hints: string[];
    bestStars: StarCount;
    /** Called with the design when a run beats the Challenge, even if an earlier one did better. */
    onBeaten: (stars: StarCount, layout: Layout) => void;
  };
  /** Offered with the result of a run that finishes this step. Does the same as the button that moves on. */
  next?: { label: string; onContinue: () => void };
}

/** The mat and the panels around it. Has to be inside a `screen-play`, which places them. */
export function Simulator({ scenario, keepAs, note, challenge, next }: SimulatorProps) {
  const { traffic } = scenario;
  const matRef = useRef<HTMLDivElement>(null);
  const clearRef = useRef<HTMLDivElement>(null);
  const playback = usePlayback(traffic.seconds);
  const editor = useDesignEditor(scenario, keepAs, playback, matRef, clearRef);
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
  const onBeaten = challenge?.onBeaten;
  useEffect(() => {
    if (stars > 0) onBeaten?.(stars, layout);
  }, [stars, layout, onBeaten]);
  // Any change to the design, a new run or a reset leaves "finished", so the offer goes with it.
  const offersNext = status === "finished" && (!challenge || stars > 0);

  let message = [notice, problem].filter(Boolean).join(" ") || scenario.intro;
  if (now && !notice) {
    if (challenge && result) message = describeScore(design, run!, result, challenge.rules, challenge.bestStars);
    else message = status === "finished" ? describeEnd(design, now) : describeMoment(design, now);
  }

  return (
    <section className="simulator" aria-label="Simulator">
      <GoalPanel title={scenario.title} note={note}>
        {challenge && (
          <>
            <ChallengeBrief
              rules={challenge.rules}
              bestStars={challenge.bestStars}
              traffic={traffic}
              result={result}
            />
            <Hints hints={challenge.hints} />
          </>
        )}
      </GoalPanel>
      <div className="panel readouts">
        <Readout label="Traffic" value={now && `${whole(now.requestsPerSecond)} per second`} />
        <Readout label="Response time" value={now && `${whole(now.responseTimeMs)} ms`} />
        <Readout label="Errors" value={now && `${whole(now.errorRate * 100)}%`} />
        <Readout label="Total cost" value={dollars(totalCost(design))} />
        <p className="mat-key moving-requests">Each bead stands for {REQUESTS_PER_BEAD} requests.</p>
      </div>
      <div className="clear-area" ref={clearRef} />
      <Mat
        ref={matRef}
        view={editor.view}
        layout={layout}
        selectedId={selected?.id}
        snapshots={snapshots}
        current={current}
        elapsed={elapsed}
        onChoose={editor.choose}
        onMove={editor.moveTo}
        onDismiss={editor.dismiss}
        onStep={editor.step}
        onStartConnect={editor.startConnecting}
        onRemove={editor.removeComponent}
      />
      {selected && (
        <Inspector
          design={design}
          component={selected}
          now={now}
          connecting={editor.connecting}
          onConnect={editor.startConnecting}
          onCancelConnect={editor.cancelConnecting}
          onDisconnect={editor.removeConnection}
          onRemove={editor.removeComponent}
          onSetTimeToLive={editor.changeTimeToLive}
        />
      )}
      <div className="panel controls">
        <div className="run-result">
          <p className="run-message" role="status">
            {stars > 0 && !notice && <Stars earned={stars} landing />}
            {message}
          </p>
          {next && offersNext && (
            <button className="button run-next" onClick={next.onContinue}>
              {next.label}
            </button>
          )}
        </div>
        <Tray
          parts={scenario.parts}
          canUndo={editor.canUndo}
          onAdd={editor.addPart}
          onDrop={editor.dropPart}
          onUndo={editor.undoLast}
        />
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
