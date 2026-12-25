import { expect, it } from "vitest";
import { simulate } from "../../engine/simulate";
import { warmUp } from "./warm-up";

it("the warm-up fails as first presented, because its one server drops requests", () => {
  const end = simulate(warmUp.design, warmUp.traffic).snapshots.at(-1)!;

  expect(end.failed).toBeGreaterThan(0);
  expect(end.components.server!.state).toBe("failing");
  expect(end.components.database!.state).toBe("calm");
});
