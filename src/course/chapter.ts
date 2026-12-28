import type { ComponentType } from "react";
import type { Challenge } from "../engine/challenge";
import type { Component } from "../engine/simulate";
import type { Scenario } from "../simulator/scenario";

/** One part of a Chapter, such as the Warm-up. Without content it shows a placeholder. */
export interface Step {
  /** Used in addresses and saved progress, so it must never change. */
  id: string;
  name: string;
  warmUp?: WarmUp;
  lesson?: Lesson;
  challenge?: ChallengeStep;
  defence?: DefenceStep;
}

export interface WarmUp {
  /** Tells the Learner that failing is expected. */
  note: string;
  scenario: Scenario;
}

/** Reading that explains what the Learner has just seen. */
export interface Lesson {
  title: string;
  /** The lesson's sections, in order. */
  Text: ComponentType;
}

export interface ChallengeStep {
  /** Sets the scene and says how to win. */
  note: string;
  scenario: Scenario;
  rules: Challenge;
  /** Shown one at a time, from a nudge to nearly the answer. */
  hints: string[];
}

/** Asks the Learner to justify the design that beat this Chapter's Challenge. */
export interface DefenceStep {
  title: string;
  question: string;
  /** Smaller questions that help to answer it. */
  prompts: string[];
  /** Shown only once the Learner has submitted their own. */
  ModelAnswer: ComponentType;
  /** What a good Defence covers. The ids are saved, so they must never change. */
  checklist: { id: string; text: string }[];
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

/** The step to continue with: the first unfinished one, or the first of all once every step is finished. */
export function placeIn({ steps }: Chapter, finished: string[]): Step {
  return steps.find((step) => !finished.includes(step.id)) ?? steps[0]!;
}

/** Returns nothing after the last step. */
export function nextStep({ steps }: Chapter, step: Step): Step | undefined {
  return steps[steps.indexOf(step) + 1];
}
