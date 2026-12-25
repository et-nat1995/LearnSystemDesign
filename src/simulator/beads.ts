import { SNAPSHOTS_PER_SECOND, type Snapshot } from "../engine/simulate";

export const REQUESTS_PER_BEAD = 100;

/**
 * Ages, in seconds, of the beads released in the last `lifetime` seconds.
 * One is released each time the running count passes another REQUESTS_PER_BEAD.
 */
export function beadAges(
  snapshots: Snapshot[],
  count: (snapshot: Snapshot) => number,
  elapsed: number,
  lifetime: number,
): number[] {
  const ages: number[] = [];
  const first = Math.max(0, Math.floor((elapsed - lifetime) * SNAPSHOTS_PER_SECOND));
  const last = Math.min(snapshots.length - 1, Math.floor(elapsed * SNAPSHOTS_PER_SECOND));
  for (let i = first; i <= last; i++) {
    const before = i === 0 ? 0 : count(snapshots[i - 1]!);
    const after = count(snapshots[i]!);
    for (let bead = Math.floor(before / REQUESTS_PER_BEAD) + 1; bead * REQUESTS_PER_BEAD <= after; bead++) {
      const withinStep = (bead * REQUESTS_PER_BEAD - before) / (after - before);
      const age = elapsed - (i + withinStep) / SNAPSHOTS_PER_SECOND;
      if (age >= 0 && age < lifetime) ages.push(age);
    }
  }
  return ages;
}
