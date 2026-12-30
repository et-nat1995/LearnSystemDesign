import { expect, test, type Locator, type Page } from "@playwright/test";
import { script as cachingScript } from "../src/content/caching/video/script";
import { script as queuesScript } from "../src/content/queues/video/script";
import { script as scalingScript } from "../src/content/scaling-and-load-balancing/video/script";

const chapters = [
  { id: "scaling-and-load-balancing", title: "from one server to several", script: scalingScript },
  { id: "caching", title: "a cache beside the database", script: cachingScript },
  { id: "queues", title: "a queue before the workers", script: queuesScript },
];

async function openLesson(page: Page, { id, title }: (typeof chapters)[number]) {
  await page.goto(`/#/${id}/warm-up`);
  await page.getByRole("button", { name: "Continue to the reading and video" }).first().click();
  return page.getByLabel(`Video: ${title}`);
}

const play = (video: Locator) =>
  video.evaluate((element: HTMLVideoElement) => {
    // Muted, because browsers may refuse to start sound without a click.
    element.muted = true;
    return element.play();
  });
const read = (video: Locator, property: "currentTime" | "duration") =>
  video.evaluate((element: HTMLVideoElement, name) => element[name], property);

for (const chapter of chapters) test(`the ${chapter.id} lesson has a video of 2 to 3 minutes, with captions that match its script`, async ({ page }) => {
  const video = await openLesson(page, chapter);
  const spoken = chapter.script.flatMap((scene) => scene.lines.map((line) => line.text));
  await expect(video).toBeVisible();

  // If the words differ, the script was edited without running `npm run video` for the chapter.
  const captions = () =>
    video.evaluate((element: HTMLVideoElement) =>
      [...(element.textTracks[0]?.cues ?? [])].map((cue) => ({ text: (cue as VTTCue).getCueAsHTML().textContent, end: cue.endTime })),
    );
  await expect.poll(async () => (await captions()).map((cue) => cue.text)).toEqual(spoken);
  await expect(video).toHaveJSProperty("textTracks.0.mode", "showing");

  const lastCaptionEnds = (await captions()).at(-1)!.end;
  await expect.poll(() => read(video, "duration")).toBeGreaterThanOrEqual(lastCaptionEnds);
  expect(await read(video, "duration")).toBeGreaterThanOrEqual(120);
  expect(await read(video, "duration")).toBeLessThanOrEqual(180);
});

test("the video can be paused, seeked and replayed", async ({ page }) => {
  const video = await openLesson(page, chapters[0]!);
  await expect(video).toHaveAttribute("controls");
  await play(video);
  await expect.poll(() => read(video, "currentTime")).toBeGreaterThan(0.5);

  await video.evaluate((element: HTMLVideoElement) => element.pause());
  await expect(video).toHaveJSProperty("paused", true);

  const nearTheEnd = (await read(video, "duration")) - 1;
  await video.evaluate((element: HTMLVideoElement, second) => {
    element.currentTime = second;
  }, nearTheEnd);
  await expect(video).toHaveJSProperty("seeking", false);
  expect(await read(video, "currentTime")).toBeCloseTo(nearTheEnd, 0);

  await play(video);
  await expect(video).toHaveJSProperty("ended", true);
  await play(video);
  await expect(video).toHaveJSProperty("ended", false);
  expect(await read(video, "currentTime")).toBeLessThan(10);
});
