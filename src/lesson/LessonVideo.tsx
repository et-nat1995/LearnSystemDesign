interface LessonVideoProps {
  /** Addresses of the finished files. The captions hold every word of the narration. */
  src: string;
  captions: string;
  /** Names the video for Learners who can't see it. */
  title: string;
  caption: string;
}

/** A narrated video that the Learner starts, with captions on until they turn them off. */
export function LessonVideo({ src, captions, title, caption }: LessonVideoProps) {
  return (
    <figure className="lesson-video">
      <video controls playsInline preload="metadata" aria-label={`Video: ${title}`} src={src}>
        <track kind="captions" src={captions} srcLang="en" label="English" default />
      </video>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
