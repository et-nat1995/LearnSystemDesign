import { useState } from "react";

/** Help for a Learner who is stuck, shown one hint at a time. */
export function Hints({ hints }: { hints: string[] }) {
  const [shown, setShown] = useState(0);
  const allShown = shown >= hints.length;
  let action = shown === 0 ? "Show a hint" : "Show another hint";
  if (allShown) action = "No more hints";

  return (
    <section className="hints" aria-label="Hints">
      <button className="button" aria-disabled={allShown} onClick={() => !allShown && setShown(shown + 1)}>
        {action}
      </button>
      <p className="hints-note">Hints don't cost stars.</p>
      <ol aria-live="polite">
        {hints.slice(0, shown).map((hint) => (
          <li key={hint}>{hint}</li>
        ))}
      </ol>
    </section>
  );
}
