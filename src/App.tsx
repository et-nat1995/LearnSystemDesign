import { useEffect, useRef, useState } from "react";
import { chapters, comingSoon } from "./content/course";
import { ChapterScreen } from "./course/ChapterScreen";
import { isOpen } from "./course/chapter";
import { CourseMap } from "./course/CourseMap";
import { load, progressIn, save, withFinished, withLastOpened } from "./course/progress";
import { addressOf, goTo, MAP_ADDRESS, useAddress } from "./course/useAddress";
import "./course/course.css";

export function App() {
  const [progress, setProgress] = useState(load);
  useEffect(() => save(progress), [progress]);

  const { chapterId, stepId } = useAddress();
  const chapter = chapters.find((c) => c.id === chapterId);
  const { finished } = progressIn(progress, chapterId ?? "");
  // An address that is unknown, or not open yet, shows the Course Map.
  const step = chapter?.steps.find((s) => s.id === stepId && isOpen(chapter, finished, s.id));

  useEffect(() => {
    if (chapter && step) setProgress((before) => withLastOpened(before, chapter.id, step.id));
  }, [chapter, step]);
  useNewScreen(step && chapter ? `${step.name} – ${chapter.title}` : "Course map");

  if (!chapter || !step) return <CourseMap chapters={chapters} comingSoon={comingSoon} progress={progress} />;

  function finish() {
    setProgress(withFinished(progress, chapter!.id, step!.id));
    const next = chapter!.steps[chapter!.steps.indexOf(step!) + 1];
    goTo(next ? addressOf(chapter!.id, next.id) : MAP_ADDRESS);
  }
  return <ChapterScreen key={step.id} chapter={chapter} step={step} finished={finished} onFinish={finish} />;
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
