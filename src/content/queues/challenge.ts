import type { ChallengeStep } from "../../course/chapter";
import { loadBalancer, queue, server, worker } from "../parts";
import { warmUp } from "./warm-up";

/** A queue lets a few workers win. Without one, the burst needs six, which goes far over the budget. */
export const ticketSale: ChallengeStep = {
  note: "Tickets for a big concert go on sale, and fans all order at once. Each order is a job: a worker makes the ticket and emails it. Meet every target within the budget to win.",
  scenario: {
    title: "Tickets on sale",
    intro: "Change the design until every fan gets a quick answer and a ticket soon after, then run the traffic to see how it does.",
    design: warmUp.design,
    positions: warmUp.positions,
    parts: [loadBalancer, server, queue, worker],
    traffic: {
      seconds: 30,
      rates: [
        { second: 0, requestsPerSecond: 100 },
        { second: 4, requestsPerSecond: 900 },
        { second: 10, requestsPerSecond: 900 },
        { second: 16, requestsPerSecond: 200 },
      ],
    },
  },
  rules: {
    targets: [
      { measure: "slowest-response-ms", atMost: 400 },
      { measure: "error-rate", atMost: 0.01 },
      { measure: "slowest-job-s", atMost: 10 },
    ],
    budget: 370,
    starCosts: [320, 280],
  },
  hints: [
    "Run the first design and see which component drops requests. A fan needs to know that the order went through, not to wait for the ticket itself. Where could the job wait instead?",
    "Put a queue between the servers and the workers. Then check that there are enough servers for the peak, with a load balancer to share the traffic.",
    "The workers don't have to match the peak, because the queue holds what they can't do yet. They have to catch up fast enough for the last ticket in line. Two are too slow, so add one at a time.",
  ],
};
