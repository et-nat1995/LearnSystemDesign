import { useMemo } from "react";
import { simulate, SNAPSHOTS_PER_SECOND } from "../engine/simulate";
import { REQUESTS_PER_BEAD } from "./beads";
import { Mat } from "./Mat";
import { describeEnd, describeMoment } from "./describeRun";
import type { Scenario } from "./scenario";
import { usePlayback } from "./usePlayback";
import "./simulator.css";

export function Simulator({ scenario }: { scenario: Scenario }) {
  const { design, traffic } = scenario;
  const { snapshots, totalCost } = useMemo(() => simulate(design, traffic), [design, traffic]);
  const { elapsed, status, play, pause, reset } = usePlayback(traffic.seconds);

  const current =
    status === "ready" ? undefined : Math.min(Math.floor(elapsed * SNAPSHOTS_PER_SECOND), snapshots.length - 1);
  const now = current === undefined ? undefined : snapshots[current];

  let message = scenario.intro;
  if (now) message = status === "finished" ? describeEnd(design, now) : describeMoment(design, now);

  return (
    <section className="simulator" aria-label="Simulator">
      <div className="readouts">
        <Readout label="Traffic" value={now && `${whole(now.requestsPerSecond)} per second`} />
        <Readout label="Response time" value={now && `${whole(now.responseTimeMs)} ms`} />
        <Readout label="Errors" value={now && `${whole(now.errorRate * 100)}%`} />
        <Readout label="Total cost" value={`$${whole(totalCost)}`} />
      </div>
      <Mat scenario={scenario} snapshots={snapshots} current={current} elapsed={elapsed} />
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
          <button className="button button-main" onClick={play}>
            {{ ready: "Run traffic", paused: "Resume", finished: "Run again" }[status]}
          </button>
        )}
        <button className="button" onClick={reset}>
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

const whole = (value: number) => Math.round(value).toLocaleString("en");
