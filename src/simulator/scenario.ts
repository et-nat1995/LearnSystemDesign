import type { Design, Traffic } from "../engine/simulate";

/** A ready-made design for the Simulator, with where each Component sits. */
export interface Scenario {
  title: string;
  /** Shown until the Learner runs the design. */
  intro: string;
  design: Design;
  /** Top left of each Component by id, in mat cells. */
  positions: Record<string, { column: number; row: number }>;
  traffic: Traffic;
}
