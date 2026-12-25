import { Simulator } from "../simulator/Simulator";
import type { Chapter, Step } from "./chapter";
import { StepNav } from "./StepNav";
import { MAP_ADDRESS } from "./useAddress";

interface ChapterScreenProps {
  chapter: Chapter;
  step: Step;
  finished: string[];
  onFinish: () => void;
}

/** One step of a Chapter, with the way to the others. */
export function ChapterScreen({ chapter, step, finished, onFinish }: ChapterScreenProps) {
  const { warmUp } = step;
  const next = chapter.steps[chapter.steps.indexOf(step) + 1];

  return (
    <main className={`screen ${warmUp ? "screen-simulator" : "screen-lesson"}`}>
      <header className="chapter-header">
        <a className="text-link" href={MAP_ADDRESS}>
          Course map
        </a>
        <p>{chapter.title}</p>
      </header>
      <StepNav chapter={chapter} current={step} finished={finished} />
      <div className="step">
        <h1 tabIndex={-1}>{warmUp?.scenario.title ?? step.name}</h1>
        {warmUp ? (
          <>
            <p className="step-note">{warmUp.note}</p>
            <p className="wider-screen">The simulator needs a wider screen. Open it on a laptop to run this design.</p>
            <Simulator scenario={warmUp.scenario} />
          </>
        ) : (
          <p className="step-note">This step isn't built yet. You can move on, and come back once it's ready.</p>
        )}
        {/* The Simulator already has a main button. */}
        <button className={warmUp ? "button step-finish" : "button button-main step-finish"} onClick={onFinish}>
          {next ? `Continue to the ${next.name.toLowerCase()}` : "Finish the chapter"}
        </button>
      </div>
    </main>
  );
}
