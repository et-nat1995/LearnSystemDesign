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
  onDefend: (changes: Partial<Defence>) => void;
  onFinish: () => void;
}

/** One step of a Chapter, with the way to the others. */
export function ChapterScreen(props: ChapterScreenProps) {
  const { chapter, step, finished, bestStars, onBeaten, design, defence, onDefend, onFinish } = props;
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
          note={played.note}
          challenge={challenge && { rules: challenge.rules, hints: challenge.hints, bestStars, onBeaten }}
          next={{ label: finishLabel, onContinue: onFinish }}
        />
      </main>
    );
  }

  if (step.defence) {
    const challengeStep = chapter.steps.find((s) => s.challenge);
    return (
      <main className="screen screen-defence">
        <header className="chapter-header">
          {mapLink}
          <p>{chapter.title}</p>
        </header>
        {steps}
        <div className="step">
          <h1 tabIndex={-1}>{step.defence.title}</h1>
          {design ? (
            <DefenceWriter step={step.defence} design={design} defence={defence} onChange={onDefend} />
          ) : (
            <>
              <p className="step-note">
                This step is about the design you beat the challenge with, and there isn't one saved yet. Beat the
                challenge, then come back to defend it.
              </p>
              {challengeStep && (
                <a className="text-link" href={addressOf(chapter.id, challengeStep.id)}>
                  Go to the challenge
                </a>
              )}
            </>
          )}
          {/* Until the defence is submitted, submitting it is the main action. */}
          <button className={defence.submitted ? "button button-main" : "button"} onClick={onFinish}>
            {finishLabel}
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className={lesson ? "screen screen-rail screen-lesson" : "screen screen-rail"}>
      <header className="chapter-header">
        {mapLink}
        <p>{chapter.title}</p>
      </header>
      {steps}
      <div className="step">
        <h1 tabIndex={-1}>{lesson?.title ?? step.name}</h1>
        {lesson ? (
          <div className="lesson">
            <lesson.Text />
          </div>
        ) : (
          <p className="step-note">This step isn't built yet. You can move on, and come back once it's ready.</p>
        )}
        <button className="button button-main" onClick={onFinish}>
          {finishLabel}
        </button>
      </div>
    </main>
  );
}
