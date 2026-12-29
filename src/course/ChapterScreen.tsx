import type { StarCount } from "../engine/challenge";
import { DefenceWriter } from "../defence/DefenceWriter";
import type { Layout } from "../simulator/layout";
import { Simulator } from "../simulator/Simulator";
import "../lesson/lesson.css";
import { nextStep, type Chapter, type Step } from "./chapter";
import type { Defence } from "./progress";
import { StepNav } from "./StepNav";
import { addressOf, MAP_ADDRESS } from "./useAddress";

interface ChapterScreenProps {
  chapter: Chapter;
  step: Step;
  finished: string[];
  bestStars: StarCount;
  onBeaten: (stars: StarCount, layout: Layout) => void;
  /** What the Learner beat this Chapter's Challenge with. */
  design: Layout | undefined;
  defence: Defence;
  /** False while the browser refuses to save. */
  isSaved: boolean;
  onDefend: (defence: Defence) => void;
  onFinish: () => void;
}

/** One step of a Chapter, with the way to the others. */
export function ChapterScreen(props: ChapterScreenProps) {
  const { chapter, step, finished, bestStars, onBeaten, design, defence, isSaved, onDefend, onFinish } = props;
  const { warmUp, lesson, challenge } = step;
  const played = warmUp ?? challenge;
  const next = nextStep(chapter, step);
  const mapLink = (
    <a className="text-link" href={MAP_ADDRESS}>
      Course map
    </a>
  );
  const steps = <StepNav chapter={chapter} current={step} finished={finished} />;
  const finishLabel = next ? `Continue to the ${next.name.toLowerCase()}` : "Finish the chapter";

  if (played) {
    return (
      <main className="screen screen-play">
        <div className="panel way-around">
          {mapLink}
          {steps}
          {/* The Simulator already has a main button. */}
          <button className="button" onClick={onFinish}>
            {finishLabel}
          </button>
        </div>
        <Simulator
          scenario={played.scenario}
          keepAs={`design/${chapter.id}/${step.id}`}
          note={played.note}
          challenge={challenge && { rules: challenge.rules, hints: challenge.hints, bestStars, onBeaten }}
          next={{ label: finishLabel, onContinue: onFinish }}
        />
      </main>
    );
  }

  let className = "screen screen-rail";
  if (lesson) className += " screen-lesson";
  if (step.defence) className = "screen screen-defence";
  // Until a Defence is submitted, submitting it is the main action.
  const finishIsMain = !step.defence || defence.submitted;

  return (
    <main className={className}>
      <header className="chapter-header">
        {mapLink}
        <p>{chapter.title}</p>
      </header>
      {steps}
      <div className="step">
        <h1 tabIndex={-1}>{(lesson ?? step.defence)?.title ?? step.name}</h1>
        {lesson && (
          <div className="lesson">
            <lesson.Text />
          </div>
        )}
        {step.defence && design && (
          <DefenceWriter step={step.defence} design={design} defence={defence} isSaved={isSaved} onChange={onDefend} />
        )}
        {step.defence && !design && <NothingToDefend chapter={chapter} />}
        {!lesson && !step.defence && (
          <p className="step-note">This step isn't built yet. You can move on, and come back once it's ready.</p>
        )}
        <button className={finishIsMain ? "button button-main" : "button"} onClick={onFinish}>
          {finishLabel}
        </button>
      </div>
    </main>
  );
}

function NothingToDefend({ chapter }: { chapter: Chapter }) {
  const challengeStep = chapter.steps.find((s) => s.challenge);
  return (
    <>
      <p className="step-note">
        This step is about the design you beat the challenge with, and there isn't one saved yet. Beat the challenge,
        then come back to defend it.
      </p>
      {challengeStep && (
        <a className="text-link" href={addressOf(chapter.id, challengeStep.id)}>
          Go to the challenge
        </a>
      )}
    </>
  );
}
