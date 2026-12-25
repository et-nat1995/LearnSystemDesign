import type { StarCount } from "../engine/challenge";
import "./stars.css";

interface StarsProps {
  earned: StarCount;
  /** Bounce the earned ones in, for the moment a Challenge is beaten. */
  landing?: boolean;
}

/** Three Stars, filled in as they are earned. Say the number in text beside them. */
export function Stars({ earned, landing = false }: StarsProps) {
  return (
    <span className={landing ? "stars stars-landing" : "stars"} aria-hidden="true">
      {[1, 2, 3].map((number) => (
        <Star key={number} earned={number <= earned} />
      ))}
    </span>
  );
}

export function Star({ earned }: { earned: boolean }) {
  return (
    <svg className={earned ? "star star-earned" : "star"} viewBox="0 0 24 24" aria-hidden="true">
      <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5L2.5 9.4l6.6-.9Z" />
    </svg>
  );
}
