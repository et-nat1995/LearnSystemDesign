import { useEffect, useState } from "react";

/** What is saved in the browser. When its shape changes, raise the version and migrate older data in `read`. */
export interface Progress {
  version: 1;
  /** Ids of finished steps, by Chapter id. */
  finished: Record<string, string[]>;
}

const KEY = "progress";
/** Holds saved data this version can't read, so that starting afresh doesn't destroy it. */
const UNREADABLE_KEY = "progress-unreadable";

const nothingFinished: Progress = { version: 1, finished: {} };

/** The Learner's progress, saved as it changes and kept in step with other tabs. */
export function useProgress() {
  const [progress, setProgress] = useState(load);

  useEffect(() => {
    const update = () => setProgress(load());
    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, []);

  return {
    progress,
    finish(chapterId: string, stepId: string) {
      const before = finishedIn(progress, chapterId);
      if (before.includes(stepId)) return;
      const next = { ...progress, finished: { ...progress.finished, [chapterId]: [...before, stepId] } };
      setProgress(next);
      save(next);
    },
  };
}

export const finishedIn = ({ finished }: Progress, chapterId: string): string[] => finished[chapterId] ?? [];

function load(): Progress {
  try {
    return read(localStorage.getItem(KEY)) ?? nothingFinished;
  } catch {
    return nothingFinished; // The browser blocks storage.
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
    const value = JSON.parse(saved ?? "null") as Partial<Progress> | null;
    const { version, finished } = value ?? {};
    if (version !== 1 || typeof finished !== "object" || finished === null) return undefined;
    return Object.values(finished).every(Array.isArray) ? { version, finished } : undefined;
  } catch {
    return undefined;
  }
}
