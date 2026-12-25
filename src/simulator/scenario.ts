import type { Traffic } from "../engine/simulate";
import type { Layout, Part } from "./layout";

/** A ready-made design for the Simulator, and what the Learner can add to it. */
export interface Scenario extends Layout {
  title: string;
  /** Shown until the Learner runs the design. */
  intro: string;
  /** One of each kind that can be added. */
  parts: Part[];
  traffic: Traffic;
}
