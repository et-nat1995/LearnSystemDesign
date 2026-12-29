import { useEffect, useRef } from "react";
import { chapters, comingSoon } from "./content/course";
import { Backup } from "./course/Backup";
import { ChapterScreen } from "./course/ChapterScreen";
import { isOpen, nextStep } from "./course/chapter";
import { CourseMap } from "./course/CourseMap";
import { bestStarsIn, defenceIn, designIn, finishedIn, useProgress } from "./course/progress";
import { addressOf, goTo, MAP_ADDRESS, useAddress } from "./course/useAddress";
import "./course/course.css";

export function App() {
  const { progress, latestProgress, isSaved, finish, earn, defend, replace, reset } = useProgress();
  const { chapterId, stepId } = useAddress();
  const chapter = chapters.find((c) => c.id === chapterId);
  const finished = finishedIn(progress, chapterId ?? "");
  // An address that is unknown, or not open yet, shows the Course Map.
  const step = chapter?.steps.find((s) => s.id === stepId && isOpen(chapter, finished, s.id));

  useNewScreen(step && chapter ? `${step.name} – ${chapter.title}` : "Course map");

  if (!chapter || !step) {
    return (
      <CourseMap chapters={chapters} comingSoon={comingSoon} progress={progress}>
        <Backup latestProgress={latestProgress} isSaved={isSaved} onImport={replace} onReset={reset} />
      </CourseMap>
    );
  }

  const next = nextStep(chapter, step);
  return (
    <ChapterScreen
      key={step.id}
      chapter={chapter}
      step={step}
      finished={finished}
      bestStars={bestStarsIn(progress, chapter.id)}
      onBeaten={(stars, layout) => earn(chapter.id, stars, layout)}
      design={designIn(progress, chapter.id)}
      defence={defenceIn(progress, chapter.id)}
      isSaved={isSaved}
      onDefend={(defence) => defend(chapter.id, defence)}
      onFinish={() => {
        finish(chapter.id, step.id);
        goTo(next ? addressOf(chapter.id, next.id) : MAP_ADDRESS);
      }}
    />
  );
}

/** Names the page after its screen. When the screen changes, starts it from its heading. */
function useNewScreen(name: string) {
  const shown = useRef(name);
  useEffect(() => {
    document.title = `${name} – Learn System Design`;
    if (shown.current === name) return;
    shown.current = name;
    window.scrollTo(0, 0);
    document.querySelector("h1")?.focus({ preventScroll: true });
  }, [name]);
}
