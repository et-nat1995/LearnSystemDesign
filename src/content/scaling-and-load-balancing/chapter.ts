import type { Chapter } from "../../course/chapter";
import { lunchtimeRush } from "./challenge";
import { defence } from "./defence";
import { lesson } from "./lesson";
import { warmUp } from "./warm-up";

export const scalingAndLoadBalancing: Chapter = {
  id: "scaling-and-load-balancing",
  title: "Scaling and load balancing",
  toy: "load-balancer",
  steps: [
    {
      id: "warm-up",
      name: "Warm-up",
      warmUp: {
        note: "This warm-up is meant to fail, so expect dropped requests. Try to fix the design if you like, or move on: the next step explains what went wrong.",
        scenario: warmUp,
      },
    },
    { id: "reading", name: "Reading and video", lesson },
    { id: "challenge", name: "Challenge", challenge: lunchtimeRush },
    { id: "defence", name: "Defence", defence },
  ],
};
