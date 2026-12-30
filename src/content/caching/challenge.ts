import type { ChallengeStep } from "../../course/chapter";
import { cache, database, loadBalancer, server } from "./parts";
import { warmUp } from "./warm-up";

/** Only a middling time to live wins: a short one overloads the database, and a long one gives old news. */
export const breakingNews: ChallengeStep = {
  note: "A big story breaks on a news site. Readers want any of 4,000 articles, and corrections have to reach them quickly. Meet every target within the budget to win.",
  scenario: {
    title: "Breaking news",
    intro: "Change the design until it can handle the rush without showing old news, then run the traffic to see how it does.",
    design: warmUp.design,
    positions: warmUp.positions,
    parts: [loadBalancer, server, cache, database],
    traffic: {
      seconds: 20,
      rates: [
        { second: 0, requestsPerSecond: 400 },
        { second: 8, requestsPerSecond: 1400 },
        { second: 10, requestsPerSecond: 1800 },
        { second: 12, requestsPerSecond: 1400 },
      ],
      differentAnswers: 4000,
    },
  },
  rules: {
    targets: [
      { measure: "slowest-response-ms", atMost: 400 },
      { measure: "error-rate", atMost: 0.01 },
      { measure: "stalest-answer-s", atMost: 10 },
    ],
    budget: 410,
    starCosts: [360, 310],
  },
  hints: [
    "Run the first design and see which component drops requests. Many readers open the same articles. Which component can answer a repeat request without the database?",
    "A cache only helps the servers connected to it. Connect every server to the same cache and to the database, and check that there are enough servers for the traffic too.",
    "Choose the cache to change its time to live. The longest one allowed is set by the target for how old answers can be. A much shorter one sends too many requests back to the database.",
  ],
};
