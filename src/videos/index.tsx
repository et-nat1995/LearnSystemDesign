import { useEffect, useState } from "react";
import { cancelRender, Composition, continueRender, delayRender, registerRoot } from "remotion";
import "@fontsource-variable/gabarito";
import "../styles/tokens.css";
import "../styles/base.css";
import { videoSeconds } from "./script";
import { Video, type VideoProps } from "./Video";

/* Where Remotion starts. Only scripts/render-video.mjs loads this, never the app. */

const FPS = 30;
const nothingYet: VideoProps = { chapter: "scaling-and-load-balancing", cues: [], recordings: [] };

document.documentElement.dataset.mode = "light";
// Labels are then 42px in the finished frame, at the scale that Video draws with.
document.documentElement.dataset.textSize = "x-large";

function Root() {
  // Text drawn before its font arrives would be rendered in the wrong one. Copies
  // --weight-strong and --font-display, so change them together.
  const [font] = useState(() => delayRender("Loading the display font"));
  useEffect(() => {
    document.fonts.load('650 1rem "Gabarito Variable"').then(() => continueRender(font), cancelRender);
  }, [font]);

  return (
    <Composition
      id="video"
      component={Video}
      width={1920}
      height={1080}
      fps={FPS}
      defaultProps={nothingYet}
      calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil(videoSeconds(props.cues) * FPS) })}
    />
  );
}

registerRoot(Root);
