import type { Component } from "../engine/simulate";
import type { Scenario } from "../simulator/scenario";

/** One part of a Chapter, such as the Warm-up. Without content it shows a placeholder. */
export interface Step {
  /** Used in addresses and saved progress, so it must never change. */
  id: string;
  name: string;
  warmUp?: WarmUp;
}

export interface WarmUp {
  /** Tells the Learner that failing is expected. */
  note: string;
  scenario: Scenario;
}

export interface Chapter {
  /** Used in addresses and saved progress, so it must never change. */
  id: string;
  title: string;
  /** The Component that stands for this Chapter on the Course Map. */
  toy: Component["kind"];
  /** In the order they are taken. */
  steps: Step[];
}

/** A Chapter that is planned but can't be entered. */
export interface ComingSoon {
  title: string;
}

/** Whether a step can be entered: the first one, any finished one, and the one after it. */
export function isOpen({ steps }: Chapter, finished: string[], id: string): boolean {
  const index = steps.findIndex((step) => step.id === id);
  if (index === -1) return false;
  return index === 0 || finished.includes(id) || finished.includes(steps[index - 1]!.id);
}
