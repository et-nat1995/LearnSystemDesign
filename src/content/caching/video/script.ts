import type { VideoScript } from "../../../videos/script";
import type { SceneId } from "./scenes";

/*
 * After editing this, run `npm run video caching` to update video.webm and
 * captions.vtt. The designs are in scenes.ts, and scenes.test.ts checks that
 * each run does what the narration says at that moment.
 */
export const script: VideoScript<SceneId> = [
  {
    scene: "no cache",
    from: 3,
    numbers: { clients: "traffic" },
    lines: [
      { text: "This is the system from the warm-up. Two servers share the traffic, and both use one database." },
      { text: "The database can finish 600 requests every second.", numbers: { database: "traffic" } },
      { showing: 20, text: "Then more clients arrive, and the traffic climbs.", numbers: { clients: "traffic" } },
      {
        showing: 27,
        text: "The servers keep up. But every request also needs the database, and now it can't finish them all.",
        numbers: { clients: "traffic", database: "waiting" },
      },
      { showing: 36, text: "Its queue fills up, and requests are dropped.", numbers: { clients: "traffic", database: "dropped" } },
      { text: "Another server wouldn't help. It would only pass on the same requests." },
    ],
  },
  {
    scene: "ten seconds",
    from: 0,
    numbers: { cache: "hit rate" },
    lines: [
      { text: "Many of those requests ask for the same things. So let's keep a copy of each answer, in a cache." },
      { text: "The servers look there first. If the answer is in the cache, that's a hit, and the database isn't needed." },
      { text: "If it isn't, that's a miss. The server asks the database, and puts a copy in the cache for next time." },
      { text: "A cache starts empty, so at first there are many misses. Then it fills up, and the hit rate climbs." },
      {
        showing: 45,
        text: "Now the traffic is back at 900 requests a second. But nine out of ten are hits.",
        numbers: { clients: "traffic", cache: "hit rate", database: "traffic" },
      },
      { text: "Only about 90 a second still reach the database, so it stays calm." },
      { text: "Answers are faster too, because reading a copy is quick.", numbers: { clients: "response time" } },
    ],
  },
  {
    scene: "one second",
    from: 20,
    numbers: { cache: "hit rate", database: "traffic" },
    lines: [
      { text: "There's a catch. When the data changes, the copy doesn't. So each copy gets a time to live." },
      { text: "Here, that's just one second. Answers are never very old, but most are thrown away before they're used again." },
      { text: "Fewer than half the requests are hits, and the database is busy." },
    ],
  },
  {
    scene: "one minute",
    from: 100,
    numbers: { cache: "hit rate", database: "traffic" },
    lines: [
      { text: "With a whole minute, almost every request is a hit, and the database has hardly anything to do." },
      { text: "But when something is corrected, clients may see the old version for up to a minute." },
      { text: "So first ask how old an answer may be. Then check that the database can handle the misses." },
    ],
  },
  {
    scene: "cache lost",
    from: 5,
    numbers: { database: "traffic" },
    lines: [
      { text: "One last warning. Suppose the cache fails, and the servers go straight to the database." },
      { text: "All the traffic lands on it at once, and it drops requests again.", numbers: { database: "dropped" } },
      { text: "The system had come to depend on its cache. So plan for the day it's empty, or gone." },
    ],
  },
  {
    scene: "ten seconds",
    from: 60,
    numbers: { clients: "traffic", cache: "hit rate" },
    lines: [
      { text: "A cache works best when many requests ask for the same things, and those things don't change often." },
      { text: "Choose a time to live that people can accept, and watch the hit rate." },
    ],
  },
];
