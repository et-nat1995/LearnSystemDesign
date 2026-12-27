import type { VideoScript } from "../../../videos/script";

/*
 * After editing this, run `npm run video` to update video.webm and captions.vtt.
 * The picture is the Warm-up's own run, and warm-up.test.ts checks the moments
 * named here: capacity is passed after 3 seconds, and the queue is full at 7.8.
 */
export const script: VideoScript = {
  lines: [
    { showing: 0, text: "At first, the server answers every request." },
    { showing: 3, text: "Then traffic climbs past its capacity, and requests wait in a queue." },
    { showing: 7.8, text: "Once the queue is full, the server has to drop requests." },
  ],
};
