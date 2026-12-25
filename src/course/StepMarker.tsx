/** A step's number, or a tick once it is finished. */
export function StepMarker({ number, finished }: { number: number; finished: boolean }) {
  if (!finished) return <span className="step-marker">{number}</span>;
  return (
    <span className="step-marker step-marker-finished">
      <svg viewBox="0 0 20 20" role="img" aria-label="Finished:">
        <path d="m4 10 4 4 8-8" />
      </svg>
    </span>
  );
}
