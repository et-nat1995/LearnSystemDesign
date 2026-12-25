import type { StarCount } from "../engine/challenge";
import { Simulator } from "../simulator/Simulator";
import { nextStep, type Chapter, type Step } from "./chapter";
import { StepNav } from "./StepNav";
import { MAP_ADDRESS } from "./useAddress";

interface ChapterScreenProps {
  chapter: Chapter;
  step: Step;
  finished: string[];
  bestStars: StarCount;
  onStars: (stars: StarCount) => void;
  onFinish: () => void;
}

/** One step of a Chapter, with the way to the others. */
export function ChapterScreen({ chapter, step, finished, bestStars, onStars, onFinish }: ChapterScreenProps) {
  const { warmUp, challenge } = step;
  const played = warmUp ?? challenge;
  const next = nextStep(chapter, step);

  return (
    <main className={`screen ${played ? "screen-simulator" : "screen-rail"}`}>
      <header className="chapter-header">
        <a className="text-link" href={MAP_ADDRESS}>
          Course map
        </a>
        <p>{chapter.title}</p>
      </header>
      <StepNav chapter={chapter} current={step} finished={finished} />
      <div className="step">
        <h1 tabIndex={-1}>{played?.scenario.title ?? step.name}</h1>
        {played ? (
          <>
            <p className="step-note">{played.note}</p>
            <p className="wider-screen">The simulator needs a wider screen. Open it on a laptop to run this design.</p>
            <Simulator
              scenario={played.scenario}
              challenge={challenge && { rules: challenge.rules, hints: challenge.hints, bestStars, onStars }}
            />
          </>
        ) : (
          <p className="step-note">This step isn't built yet. You can move on, and come back once it's ready.</p>
        )}
        {/* The Simulator already has a main button. */}
        <button className={played ? "button step-finish" : "button button-main step-finish"} onClick={onFinish}>
          {next ? `Continue to the ${next.name.toLowerCase()}` : "Finish the chapter"}
        </button>
      </div>
    </main>
  );
}
