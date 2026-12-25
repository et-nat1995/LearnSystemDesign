import { isOpen, type Chapter } from "./chapter";

/** What is saved in the browser. When its shape changes, raise the version and migrate older data in `load`. */
export interface Progress {
  version: 1;
  /** By Chapter id. */
  chapters: Record<string, ChapterProgress>;
}

export interface ChapterProgress {
  /** Ids of finished steps. */
  finished: string[];
  /** The step the Learner was last on. */
  lastOpened?: string;
}

const KEY = "progress";

/** Reads saved progress. Starts afresh if there is none, or if it can't be understood. */
export function load(): Progress {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (isProgress(saved)) return saved;
  } catch {
    // Not valid JSON, or the browser blocks storage.
  }
  return { version: 1, chapters: {} };
}

export function save(progress: Progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // Storage is blocked or full. The course still works until the page closes.
  }
}

function isProgress(value: unknown): value is Progress {
  const { version, chapters } = (value ?? {}) as Partial<Progress>;
  return (
    version === 1 &&
    typeof chapters === "object" &&
    chapters !== null &&
    Object.values(chapters).every((chapter) => Array.isArray(chapter?.finished))
  );
}

export function progressIn({ chapters }: Progress, chapterId: string): ChapterProgress {
  return chapters[chapterId] ?? { finished: [] };
}

export function withFinished(progress: Progress, chapterId: string, stepId: string): Progress {
  const { finished, ...rest } = progressIn(progress, chapterId);
  if (finished.includes(stepId)) return progress;
  return withChapter(progress, chapterId, { ...rest, finished: [...finished, stepId] });
}

export function withLastOpened(progress: Progress, chapterId: string, stepId: string): Progress {
  const before = progressIn(progress, chapterId);
  if (before.lastOpened === stepId) return progress;
  return withChapter(progress, chapterId, { ...before, lastOpened: stepId });
}

function withChapter(progress: Progress, id: string, chapter: ChapterProgress): Progress {
  return { ...progress, chapters: { ...progress.chapters, [id]: chapter } };
}

/** The step to return to: where the Learner stopped, or else the first unfinished one. */
export function placeIn(chapter: Chapter, { finished, lastOpened }: ChapterProgress) {
  const stopped = chapter.steps.find((step) => step.id === lastOpened);
  if (stopped && isOpen(chapter, finished, stopped.id)) return stopped;
  return chapter.steps.find((step) => !finished.includes(step.id)) ?? chapter.steps[0]!;
}
