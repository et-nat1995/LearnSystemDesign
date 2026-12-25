import { useState } from "react";
import { isOpen, type Chapter, type Step } from "./chapter";
import { StepMarker } from "./StepMarker";
import { addressOf } from "./useAddress";

interface StepNavProps {
  chapter: Chapter;
  current: Step;
  finished: string[];
}

/** The steps of a Chapter. On smaller screens they collapse into a menu. */
export function StepNav({ chapter, current, finished }: StepNavProps) {
  const { steps } = chapter;
  const [expanded, setExpanded] = useState(false);

  return (
    <nav className="step-nav" aria-label="Steps">
      <button className="button step-menu" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        Step {steps.indexOf(current) + 1} of {steps.length}: {current.name}
      </button>
      <ol className={expanded ? "step-list step-list-expanded" : "step-list"}>
        {steps.map((step, i) => {
          const content = (
            <>
              <StepMarker number={i + 1} finished={finished.includes(step.id)} />
              <span className="step-name">{step.name}</span>
            </>
          );
          return (
            <li key={step.id}>
              {isOpen(chapter, finished, step.id) ? (
                <a
                  className="step-link"
                  href={addressOf(chapter.id, step.id)}
                  aria-current={step === current ? "step" : undefined}
                  onClick={() => setExpanded(false)}
                >
                  {content}
                </a>
              ) : (
                <span className="step-link step-link-closed">{content}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
