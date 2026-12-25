import type { ReactNode } from "react";
import { Star, Stars } from "../artwork/Stars";
import type { Challenge, Score, StarCount } from "../engine/challenge";
import type { Traffic } from "../engine/simulate";
import { describeMeasured, describeTarget, describeTraffic } from "./describeChallenge";
import { dollars } from "./format";

interface ChallengeBriefProps {
  rules: Challenge;
  bestStars: StarCount;
  traffic: Traffic;
  /** How the last run did. Missing until a run of the current design finishes. */
  result: Score | undefined;
}

/** What a design has to do to beat the Challenge, and how the last run did. */
export function ChallengeBrief({ rules, bestStars, traffic, result }: ChallengeBriefProps) {
  const { targets, budget, starCosts } = rules;
  const starGoals = [
    "Meet every target within the budget",
    ...starCosts.map((cost) => `Meet every target for ${dollars(cost)} or less`),
  ];

  return (
    <div className="brief">
      <Group label="Expected traffic" className="brief-traffic">
        <p>{describeTraffic(traffic)}</p>
      </Group>
      <Group label="Targets">
        <ul>
          {targets.map((target, i) => {
            const judged = result?.targets[i];
            return (
              <li key={target.measure}>
                {describeTarget(target)}
                {judged && (
                  <>
                    {" "}
                    <Verdict met={judged.met}>
                      {judged.met ? "Met" : "Missed"}: {describeMeasured(judged)}
                    </Verdict>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </Group>
      <Group label="Budget" className="brief-funds">
        <p className="brief-budget">{dollars(budget)}</p>
        {result && (
          <Verdict met={result.withinBudget}>
            {result.withinBudget ? "Within budget" : `${dollars(result.totalCost - budget)} over budget`}
          </Verdict>
        )}
      </Group>
      <Group label="Stars" shown={`Best so far: ${bestStars} of 3 stars`}>
        {/* The folded goal's short form of the list below */}
        <div className="brief-stars-row">
          <Stars earned={bestStars} />
        </div>
        <ol className="brief-stars">
          {starGoals.map((goal, i) => (
            <li key={goal}>
              <Star earned={i < bestStars} />
              {goal}
            </li>
          ))}
        </ol>
      </Group>
    </div>
  );
}

interface GroupProps {
  label: string;
  shown?: string;
  className?: string;
  children: ReactNode;
}

/** Shows its label, or other words in its place. */
function Group({ label, shown = label, className, children }: GroupProps) {
  return (
    <div className={className} role="group" aria-label={label}>
      <p className="brief-label">{shown}</p>
      {children}
    </div>
  );
}

function Verdict({ met, children }: { met: boolean; children: ReactNode }) {
  return (
    <span className={`verdict ${met ? "verdict-met" : "verdict-missed"}`}>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d={met ? "m4 10 4 4 8-8" : "m5 5 10 10m0-10L5 15"} />
      </svg>
      <span>{children}</span>
    </span>
  );
}
