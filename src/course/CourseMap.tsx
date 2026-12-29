import type { ReactNode } from "react";
import { ComponentToy } from "../artwork/ComponentToy";
import { TOY_SIZE } from "../artwork/measures";
import { Stars } from "../artwork/Stars";
import type { StarCount } from "../engine/challenge";
import { SettingsButton } from "../settings/SettingsPanel";
import { placeIn, type Chapter, type ComingSoon } from "./chapter";
import { bestStarsIn, finishedIn, type Progress } from "./progress";
import { StepMarker } from "./StepMarker";
import { addressOf } from "./useAddress";

interface CourseMapProps {
  chapters: Chapter[];
  comingSoon: ComingSoon[];
  progress: Progress;
  /** Shown below the map. */
  children: ReactNode;
}

/** Every Chapter along one path, filled in as the Learner finishes steps. */
export function CourseMap({ chapters, comingSoon, progress, children }: CourseMapProps) {
  return (
    <main className="screen">
      <header className="map-header">
        <h1 tabIndex={-1}>Course map</h1>
        <SettingsButton />
      </header>
      <ol className="course-map play-mat">
        {chapters.map((chapter) => (
          <li key={chapter.id}>
            <ChapterToy
              chapter={chapter}
              finishedIds={finishedIn(progress, chapter.id)}
              bestStars={bestStarsIn(progress, chapter.id)}
            />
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
      {children}
    </main>
  );
}

interface ChapterToyProps {
  chapter: Chapter;
  finishedIds: string[];
  bestStars: StarCount;
}

function ChapterToy({ chapter, finishedIds, bestStars }: ChapterToyProps) {
  const { steps } = chapter;
  const place = placeIn(chapter, finishedIds);
  const finished = steps.filter((step) => finishedIds.includes(step.id));
  let action = finished.length > 0 ? "Continue with" : "Start with";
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
      {steps.some((step) => step.challenge) && (
        <p className="chapter-stars">
          <Stars earned={bestStars} />
          {bestStars} of 3 stars
        </p>
      )}
      <p className="chapter-action">
        {action} the {place.name.toLowerCase()}
      </p>
    </a>
  );
}
