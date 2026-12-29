import { useEffect, useState } from "react";
import type { StarCount } from "../engine/challenge";
import { isLayout, type Layout } from "../simulator/layout";

/** What is saved in the browser. When its shape changes, raise the version and migrate older data in `readProgress`. */
export interface Progress {
  version: 3;
  /** Ids of finished steps, by Chapter id. */
  finished: Record<string, string[]>;
  /** The most Stars earned in a Challenge, by Chapter id. */
  stars: Record<string, StarCount>;
  /** The best design that beat the Challenge, by Chapter id. Missing if it was beaten before designs were saved. */
  designs: Record<string, WinningDesign>;
  /** By Chapter id. */
  defences: Record<string, Defence>;
}

export interface WinningDesign extends Layout {
  /** What this design earned. An older result, saved without its design, can have earned more. */
  stars: StarCount;
}

/** What the Learner wrote to justify their design, and how they marked it. */
export interface Defence {
  text: string;
  /** Whether it has been submitted, which reveals the model answer for good. */
  submitted: boolean;
  /** Ids of the checklist points the Learner says it covers. */
  covered: string[];
}

const KEY = "progress";
/** Holds saved data this version can't read, so that starting afresh doesn't destroy it. */
const UNREADABLE_KEY = "progress-unreadable";

const nothingFinished: Progress = { version: 3, finished: {}, stars: {}, designs: {}, defences: {} };

/** The Learner's progress, saved as it changes and kept in step with other tabs. */
export function useProgress() {
  const [progress, setProgress] = useState(() => loadSaved() ?? nothingFinished);
  const [isSaved, setIsSaved] = useState(true);

  useEffect(() => {
    // What is saved is behind what is on this page.
    if (!isSaved) return;
    const update = () => setProgress(loadSaved() ?? nothingFinished);
    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, [isSaved]);

  function change(next: Progress) {
    setProgress(next);
    setIsSaved(save(next));
  }

  /** Changes build on what is saved, because this page can miss an update from another tab. */
  const latestProgress = () => (isSaved && loadSaved()) || progress;

  return {
    progress,
    latestProgress,
    /** False once a change couldn't be saved, until one can. */
    isSaved,
    finish(chapterId: string, stepId: string) {
      const latest = latestProgress();
      const before = finishedIn(latest, chapterId);
      if (before.includes(stepId)) return setProgress(latest);
      change({ ...latest, finished: { ...latest.finished, [chapterId]: [...before, stepId] } });
    },
    /** Keeps the Stars and the design, unless an earlier result was as good or better. */
    earn(chapterId: string, stars: StarCount, design: Layout) {
      const isKept = (saved: Progress) => stars <= (designIn(saved, chapterId)?.stars ?? 0);
      if (isKept(progress)) return;
      const latest = latestProgress();
      if (isKept(latest)) return setProgress(latest);
      const best = Math.max(stars, bestStarsIn(latest, chapterId)) as StarCount;
      change({
        ...latest,
        stars: { ...latest.stars, [chapterId]: best },
        designs: { ...latest.designs, [chapterId]: { ...design, stars } },
      });
    },
    /** Saves a Defence, as it is written and marked. */
    defend(chapterId: string, defence: Defence) {
      const latest = latestProgress();
      change({ ...latest, defences: { ...latest.defences, [chapterId]: defence } });
    },
    /** Swaps everything for an imported backup. */
    replace: change,
    /** Starts the course over, including the designs left in the Simulator. */
    reset() {
      change(nothingFinished);
      try {
        sessionStorage.clear(); // Holds only those designs.
      } catch {
        // The browser blocks storage, so no designs were kept.
      }
    },
  };
}

/** Every part of the progress but the version is a record, so parts added later count too. */
export const hasProgress = ({ version: _, ...parts }: Progress) =>
  Object.values(parts).some((part) => Object.keys(part).length > 0);
export const finishedIn = ({ finished }: Progress, chapterId: string): string[] => finished[chapterId] ?? [];
export const bestStarsIn = ({ stars }: Progress, chapterId: string): StarCount => stars[chapterId] ?? 0;
export const designIn = ({ designs }: Progress, chapterId: string): WinningDesign | undefined => designs[chapterId];
export const defenceIn = ({ defences }: Progress, chapterId: string): Defence =>
  defences[chapterId] ?? { text: "", submitted: false, covered: [] };

/** Returns nothing if there is no saved progress, or it can't be read. */
function loadSaved(): Progress | undefined {
  try {
    return readProgress(localStorage.getItem(KEY));
  } catch {
    return undefined; // The browser blocks storage.
  }
}

/** Returns whether it worked. */
function save(progress: Progress): boolean {
  try {
    const before = localStorage.getItem(KEY);
    if (before !== null && !readProgress(before)) localStorage.setItem(UNREADABLE_KEY, before);
    localStorage.setItem(KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false; // Storage is blocked or full. The course still works until the page closes.
  }
}

/** Understands saved or exported data, or returns nothing if it can't. */
export function readProgress(saved: string | null): Progress | undefined {
  try {
    const value: unknown = JSON.parse(saved ?? "null");
    if (!isRecord(value) || ![1, 2, 3].includes(value.version as number)) return undefined;
    // Version 1 came before Stars, and version 2 before designs and Defences. Older data gets empty ones.
    const { finished, stars, designs, defences } = {
      ...(value.version === 1 && { stars: {} }),
      ...(value.version !== 3 && { designs: {}, defences: {} }),
      ...value,
    } as Record<string, unknown>;
    if (!isRecordOf(finished, (ids) => Array.isArray(ids))) return undefined;
    if (!isRecordOf(stars, isEarned)) return undefined;
    if (!isRecordOf(designs, (design) => isLayout(design) && isEarned((design as WinningDesign).stars)) || !isRecordOf(defences, isDefence)) return undefined;
    return { version: 3, finished, stars, designs, defences } as Progress;
  } catch {
    return undefined;
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isRecordOf = (value: unknown, isValid: (entry: unknown) => boolean) =>
  isRecord(value) && Object.values(value).every(isValid);
const isEarned = (stars: unknown) => [1, 2, 3].includes(stars as number);
const isDefence = (value: unknown) =>
  isRecord(value) &&
  typeof value.text === "string" &&
  typeof value.submitted === "boolean" &&
  Array.isArray(value.covered);
