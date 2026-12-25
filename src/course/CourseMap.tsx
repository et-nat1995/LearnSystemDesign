import { ComponentToy } from "../artwork/ComponentToy";
import { TOY_SIZE } from "../artwork/measures";
import type { Chapter, ComingSoon } from "./chapter";
import { placeIn, progressIn, type ChapterProgress, type Progress } from "./progress";
import { StepMarker } from "./StepMarker";
import { addressOf } from "./useAddress";

interface CourseMapProps {
  chapters: Chapter[];
  comingSoon: ComingSoon[];
  progress: Progress;
}

/** Every Chapter along one path, filled in as the Learner finishes steps. */
export function CourseMap({ chapters, comingSoon, progress }: CourseMapProps) {
  return (
    <main className="screen">
      <h1 tabIndex={-1}>Course map</h1>
      <ol className="course-map">
        {chapters.map((chapter) => (
          <li key={chapter.id}>
            <ChapterToy chapter={chapter} progress={progressIn(progress, chapter.id)} />
          </li>
        ))}
        {comingSoon.map(({ title }) => (
          <li key={title}>
            <div className="chapter-toy chapter-toy-soon">
              <h2>{title}</h2>
              <p>Coming soon</p>
            </div>
          </li>
        ))}
      </ol>
    </main>
  );
}

function ChapterToy({ chapter, progress }: { chapter: Chapter; progress: ChapterProgress }) {
  const { steps } = chapter;
  const place = placeIn(chapter, progress);
  const finished = steps.filter((step) => progress.finished.includes(step.id));
  let action = progress.lastOpened ? "Continue with" : "Start with";
  if (finished.length === steps.length) action = "Go back to";

  return (
    <a className="chapter-toy" href={addressOf(chapter.id, place.id)}>
      <svg viewBox={`-2 0 ${TOY_SIZE + 4} ${TOY_SIZE + 4}`} aria-hidden="true">
        <ComponentToy kind={chapter.toy} x={0} y={0} />
      </svg>
      <h2>{chapter.title}</h2>
      <div className="chapter-progress" aria-hidden="true">
        {steps.map((step, i) => (
          <StepMarker key={step.id} number={i + 1} finished={finished.includes(step)} />
        ))}
      </div>
      <p>
        {finished.length} of {steps.length} steps finished
      </p>
      <p className="chapter-action">
        {action} the {place.name.toLowerCase()}
      </p>
    </a>
  );
}
