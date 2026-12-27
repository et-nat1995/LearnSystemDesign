/*
 * Makes the Chapter's video from its script: reads the lines aloud, writes the
 * captions, then renders the animation. Run it with `npm run video`.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { script } from "../src/content/scaling-and-load-balancing/video/script.ts";
import { cuesFor, toWebVtt } from "../src/videos/script.ts";
import { narrate } from "./narrate.mjs";

const path = (relative) => fileURLToPath(new URL(`../${relative}`, import.meta.url));
const output = path("src/content/scaling-and-load-balancing/video");
const working = path(".cache/narration");
mkdirSync(working, { recursive: true });

console.log("Reading the script aloud. The first time, this downloads the voice model (326 MB).");
const narration = await narrate(script.flatMap((scene) => scene.lines.map((line) => line.text)));
const recordings = narration.map(({ wav }, i) => {
  const name = `line-${i + 1}.wav`;
  writeFileSync(`${working}/${name}`, wav);
  return name;
});
const cues = cuesFor(script, narration.map(({ seconds }) => seconds));

console.log("Rendering the animation.");
// The browser that the tests use, so that Remotion doesn't download its own.
const browser = { browserExecutable: chromium.executablePath(), chromeMode: "chrome-for-testing" };
const inputProps = { cues, recordings };
const serveUrl = await bundle({ entryPoint: path("src/videos/index.tsx"), publicDir: working });
const composition = await selectComposition({ serveUrl, id: "video", inputProps, ...browser });
await renderMedia({
  serveUrl,
  composition,
  inputProps,
  ...browser,
  // Open formats, which every current browser plays.
  codec: "vp9",
  // The flat artwork stays sharp at this quality, and every render adds a copy to git.
  crf: 42,
  audioBitrate: "96k",
  outputLocation: `${output}/video.webm`,
  onProgress: ({ progress }) => process.stdout.write(`\r${Math.floor(progress * 100)}%`),
});

// Last, so that a failed render never leaves new captions beside an old video.
writeFileSync(`${output}/captions.vtt`, toWebVtt(cues));
console.log(`\nWrote video.webm and captions.vtt to ${output}`);
