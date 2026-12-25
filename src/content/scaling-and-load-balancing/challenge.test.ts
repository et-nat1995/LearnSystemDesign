import { expect, it } from "vitest";
import { score } from "../../engine/challenge";
import { designProblem } from "../../engine/rules";
import { simulate, type Design } from "../../engine/simulate";
import { database, loadBalancer, server } from "../parts";
import { lunchtimeRush } from "./challenge";

const { scenario, rules } = lunchtimeRush;
const attempt = (design: Design) => score(simulate(design, scenario.traffic), rules);

/** A load balancer sharing the traffic between this many servers. */
function balanced(servers: number): Design {
  const ids = Array.from({ length: servers }, (_, i) => `server-${i + 1}`);
  return {
    components: [
      { id: "clients", kind: "client", name: "Clients" },
      { ...loadBalancer, id: "balancer" },
      ...ids.map((id) => ({ ...server, id })),
      { ...database, id: "database" },
    ],
    connections: [
      { from: "clients", to: "balancer" },
      ...ids.flatMap((id) => [
        { from: "balancer", to: id },
        { from: id, to: "database" },
      ]),
    ],
  };
}

it("the challenge can be run as first presented, but isn't beaten", () => {
  expect(designProblem(scenario.design)).toBeUndefined();
  expect(attempt(scenario.design).stars).toBe(0);
});

it.each([
  { servers: 2, stars: 0 },
  { servers: 3, stars: 3 },
  { servers: 4, stars: 2 },
  { servers: 5, stars: 1 },
])("$servers servers behind a load balancer earn $stars stars", ({ servers, stars }) => {
  expect(attempt(balanced(servers)).stars).toBe(stars);
});

it("six servers meet every target but go over the budget", () => {
  const result = attempt(balanced(6));

  expect(result.targets.every((t) => t.met)).toBe(true);
  expect(result).toMatchObject({ withinBudget: false, stars: 0 });
});
