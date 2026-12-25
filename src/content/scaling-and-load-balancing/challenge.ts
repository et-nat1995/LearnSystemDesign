import type { ChallengeStep } from "../../course/chapter";
import { database, loadBalancer, server } from "../parts";
import { warmUp } from "./warm-up";

/** Traffic peaks briefly above what the cheapest winning design can finish at once, so its queues have to help. */
export const lunchtimeRush: ChallengeStep = {
  note: "A food ordering app gets busy at lunchtime. Any design that meets every target within the budget beats the challenge.",
  scenario: {
    title: "The lunchtime rush",
    intro: "Change the design until it can handle the rush, then run the traffic to see how it does.",
    design: warmUp.design,
    positions: warmUp.positions,
    parts: [loadBalancer, server, database],
    traffic: {
      seconds: 18,
      rates: [
        { second: 0, requestsPerSecond: 400 },
        { second: 8, requestsPerSecond: 1400 },
        { second: 10, requestsPerSecond: 1800 },
        { second: 12, requestsPerSecond: 1300 },
      ],
    },
  },
  rules: {
    targets: [
      { measure: "slowest-response-ms", atMost: 400 },
      { measure: "error-rate", atMost: 0.01 },
    ],
    budget: 380,
    starCosts: [320, 270],
  },
  hints: [
    "One server can't handle this traffic, and clients can only send requests to one place. Which component can share requests between several servers?",
    "Choose a server to see its capacity, then compare it with the expected traffic. How many servers would it take?",
    "The peak is short. Requests that arrive during it can wait in a queue for a moment, as long as the queues empty soon after. You may not need enough servers for the very top of the peak.",
  ],
};
