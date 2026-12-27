import { expect, test } from "@playwright/test";
import { script } from "../src/content/scaling-and-load-balancing/video/script";

test("the video plays with captions that match its script", async ({ page }) => {
  await page.goto("/#/scaling-and-load-balancing/warm-up");
  await page.getByRole("button", { name: "Continue to the reading and video" }).first().click();
  const video = page.getByLabel("Video: one server running out of room");
  await expect(video).toBeVisible();

  // If the words differ, the script was edited without running `npm run video`.
  const captions = () =>
    video.evaluate((element: HTMLVideoElement) =>
      [...(element.textTracks[0]?.cues ?? [])].map((cue) => ({ text: (cue as VTTCue).getCueAsHTML().textContent, end: cue.endTime })),
    );
  await expect.poll(async () => (await captions()).map((cue) => cue.text)).toEqual(script.lines.map((line) => line.text));
  await expect(video).toHaveJSProperty("textTracks.0.mode", "showing");

  const lastCaptionEnds = (await captions()).at(-1)!.end;
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.duration)).toBeGreaterThanOrEqual(lastCaptionEnds);

  // Muted, because browsers may refuse to start sound without a click.
  await video.evaluate((element: HTMLVideoElement) => {
    element.muted = true;
    return element.play();
  });
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBeGreaterThan(0.5);
});
