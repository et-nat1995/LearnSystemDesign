import type { VideoScript } from "../../../videos/script";
import type { SceneId } from "./scenes";

/*
 * After editing this, run `npm run video queues` to update video.webm and
 * captions.vtt. The designs are in scenes.ts, and scenes.test.ts checks that
 * each run does what the narration says at that moment.
 */
export const script: VideoScript<SceneId> = [
  {
    scene: "no queue",
    from: 3,
    numbers: { clients: "response time" },
    lines: [
      { text: "This is the system from the warm-up. Each request sets off a job, and a worker does it." },
      { text: "The server waits until the job is done, and so does the client." },
      { showing: 20, text: "Then a burst arrives.", numbers: { clients: "traffic" } },
      {
        showing: 27,
        text: "The worker can finish 150 jobs a second. The rest have to wait, and so do the clients who sent them.",
        numbers: { clients: "response time", worker: "waiting" },
      },
      { showing: 36, text: "Soon there's no more room, and jobs are dropped.", numbers: { clients: "response time", worker: "dropped" } },
    ],
  },
  {
    scene: "one worker",
    from: 0,
    numbers: { clients: "response time" },
    lines: [
      { text: "Let's put a queue between them. The server adds each job to the queue, and answers the client at once." },
      { text: "The worker takes the next job when it's free." },
      { showing: 11, text: "Here comes another burst.", numbers: { clients: "traffic", queue: "waiting" } },
      { showing: 14, text: "The jobs pile up in the queue, but the worker never gets more than it can finish." },
      { showing: 21, text: "When the burst is over, the worker keeps going, until it has caught up." },
      {
        showing: 42,
        text: "Nothing was dropped, and every client had an answer in 45 milliseconds.",
        numbers: { clients: "response time", queue: "waiting" },
      },
    ],
  },
  {
    scene: "two workers",
    from: 0,
    numbers: {},
    lines: [
      { text: "But a queue doesn't make the work faster. With one worker, the last job in that burst took about 13 seconds." },
      { showing: 11, text: "With two workers, the queue stays shorter.", numbers: { queue: "job time" } },
      { showing: 18, text: "Now the slowest job takes less than three seconds." },
      { text: "So ask how late the result may be, and pay for the fewest workers that manage it." },
    ],
  },
  {
    scene: "too much work",
    from: 5,
    numbers: { clients: "traffic", queue: "waiting" },
    lines: [
      { text: "A queue is for bursts. It can't help when there's simply too much work." },
      { text: "Here, 200 requests arrive every second, all the time. The worker can only finish 150." },
      {
        showing: 60,
        text: "Clients still get quick answers, so everything looks fine. But the queue never stops growing.",
        numbers: { clients: "response time", queue: "job time" },
      },
      { showing: 120, text: "Each new job waits longer than the one before it. So measure how long jobs take, not only how fast you answer." },
      { showing: 205, text: "In the end, the queue is full too, and it drops jobs.", numbers: { queue: "dropped" } },
    ],
  },
  {
    scene: "one worker",
    from: 9,
    numbers: { clients: "traffic", queue: "waiting" },
    lines: [
      { text: "One last thing. In real systems, a worker can crash, and then its job goes back in the queue." },
      { text: "The same job may then be done twice, so make sure that does no harm." },
      { text: "Use a queue when work comes in bursts, and the client doesn't need the result right away." },
      { text: "Answer first, do the work next, and tell the client when it's done." },
    ],
  },
];
