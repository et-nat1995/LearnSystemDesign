import { useEffect, useState } from "react";
import type { StarCount } from "../engine/challenge";

/** What is saved in the browser. When its shape changes, raise the version and migrate older data in `read`. */
export interface Progress {
  version: 2;
  /** Ids of finished steps, by Chapter id. */
  finished: Record<string, string[]>;
  /** The most Stars earned in a Challenge, by Chapter id. */
  stars: Record<string, StarCount>;
}

const KEY = "progress";
/** Holds saved data this version can't read, so that starting afresh doesn't destroy it. */
const UNREADABLE_KEY = "progress-unreadable";

const nothingFinished: Progress = { version: 2, finished: {}, stars: {} };

/** The Learner's progress, saved as it changes and kept in step with other tabs. */
export function useProgress() {
  const [progress, setProgress] = useState(() => loadSaved() ?? nothingFinished);

  useEffect(() => {
    const update = () => setProgress(loadSaved() ?? nothingFinished);
    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, []);

  function change(next: Progress) {
    setProgress(next);
    save(next);
  }

  // Changes build on what is saved, because this page can miss an update from another tab.
  return {
    progress,
    finish(chapterId: string, stepId: string) {
      const latest = loadSaved() ?? progress;
      const before = finishedIn(latest, chapterId);
      if (before.includes(stepId)) return setProgress(latest);
      change({ ...latest, finished: { ...latest.finished, [chapterId]: [...before, stepId] } });
    },
    /** Keeps the Stars unless an earlier result was as good or better. */
    earn(chapterId: string, stars: StarCount) {
      if (stars <= bestStarsIn(progress, chapterId)) return;
      const latest = loadSaved() ?? progress;
      if (stars <= bestStarsIn(latest, chapterId)) return setProgress(latest);
      change({ ...latest, stars: { ...latest.stars, [chapterId]: stars } });
    },
  };
}

export const finishedIn = ({ finished }: Progress, chapterId: string): string[] => finished[chapterId] ?? [];
export const bestStarsIn = ({ stars }: Progress, chapterId: string): StarCount => stars[chapterId] ?? 0;

/** Returns nothing if there is no saved progress, or it can't be read. */
function loadSaved(): Progress | undefined {
  try {
    return read(localStorage.getItem(KEY));
  } catch {
    return undefined; // The browser blocks storage.
  }
}

function save(progress: Progress) {
  try {
    const before = localStorage.getItem(KEY);
    if (before !== null && !read(before)) localStorage.setItem(UNREADABLE_KEY, before);
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // Storage is blocked or full. The course still works until the page closes.
  }
}

/** Understands saved data, or returns nothing if it can't. */
function read(saved: string | null): Progress | undefined {
  try {
    const value = JSON.parse(saved ?? "null") as { version?: unknown; finished?: unknown; stars?: unknown } | null;
    const { version, finished } = value ?? {};
    // Version 1 came before Stars.
    const stars = version === 1 ? {} : value?.stars;
    if ((version !== 1 && version !== 2) || !isRecord(finished) || !isRecord(stars)) return undefined;
    if (!Object.values(finished).every(Array.isArray)) return undefined;
    if (!Object.values(stars).every((count) => [1, 2, 3].includes(count as number))) return undefined;
    return { version: 2, finished: finished as Progress["finished"], stars: stars as Progress["stars"] };
  } catch {
    return undefined;
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
