import { useState, type ReactNode } from "react";

/** The scene and the goal of a Step. The Learner can fold it to give the mat more room. */
export function GoalPanel({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  // Looked at when the Step opens. From then on only the Learner changes it.
  const [open, setOpen] = useState(() => window.matchMedia("(min-width: 1280px)").matches);

  return (
    <section className={open ? "panel goal" : "panel goal goal-folded"} aria-label="Goal">
      <h1 tabIndex={-1}>{title}</h1>
      <button className="button-quiet goal-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d={open ? "m5 12 5-5 5 5" : "m5 8 5 5 5-5"} />
        </svg>
        Goal details
      </button>
      <p className="goal-note">{note}</p>
      <p className="wider-screen">The simulator needs a wider screen. Open it on a laptop to run this design.</p>
      {children}
    </section>
  );
}
