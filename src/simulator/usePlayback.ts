import { useEffect, useState } from "react";

export type PlaybackStatus = "ready" | "running" | "paused" | "finished";

// Browsers stop drawing hidden tabs. Capping each step makes the run wait too.
const LONGEST_STEP_SECONDS = 0.1;

/** Moves through a run of the given length in real time. */
export function usePlayback(seconds: number) {
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const finished = elapsed >= seconds;

  useEffect(() => {
    if (!playing || finished) return;
    let last: number | undefined;
    let frame = requestAnimationFrame(function step(now) {
      const passed = Math.min((now - (last ?? now)) / 1000, LONGEST_STEP_SECONDS);
      last = now;
      setElapsed((before) => Math.min(before + passed, seconds));
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, finished, seconds]);

  let status: PlaybackStatus = "ready";
  if (finished) status = "finished";
  else if (playing) status = "running";
  else if (elapsed > 0) status = "paused";

  return {
    elapsed,
    status,
    play() {
      if (finished) setElapsed(0);
      setPlaying(true);
    },
    pause: () => setPlaying(false),
    reset() {
      setPlaying(false);
      setElapsed(0);
    },
  };
}
