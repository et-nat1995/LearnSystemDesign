import type { VideoScript } from "../../../videos/script";
import type { SceneId } from "./scenes";

/*
 * After editing this, run `npm run video scaling-and-load-balancing` to update video.webm and captions.vtt.
 * The designs are in scenes.ts, and scenes.test.ts checks that each run does
 * what the narration says at that moment.
 */
export const script: VideoScript<SceneId> = [
  {
    scene: "one server",
    from: 3,
    numbers: { clients: "traffic" },
    lines: [
      { text: "This is the system from the warm-up, before it got busy." },
      {
        text: "Clients send requests to one server, and the server uses a database to answer them.",
        numbers: { clients: "response time" },
      },
      { text: "Every component has a capacity: the most requests it can finish each second.", numbers: { clients: "traffic" } },
      { text: "This server can finish 500. Right now only 200 arrive, so it keeps up easily." },
      { showing: 25, text: "Then the app gets popular, and traffic starts to climb." },
      {
        showing: 30.2,
        text: "Now more than 500 requests arrive every second. The server can't finish them all.",
        numbers: { clients: "traffic", server: "waiting" },
      },
      { text: "The extra ones have to wait in a queue." },
      { text: "Traffic stays above capacity, so the queue keeps growing." },
      {
        text: "Each request waits for all the ones ahead of it, so answers get slower and slower.",
        numbers: { clients: "response time", server: "waiting" },
      },
      { showing: 44.4, text: "A queue can't grow forever. Once it's full, the server has to drop requests." },
      {
        text: "Notice the order: slow first, then broken.",
        numbers: { clients: "traffic", server: "dropped" },
      },
      { text: "The database is still calm. The server reached its limit first, so it holds everything back." },
      { text: "That makes the server the bottleneck, and it's the part to fix." },
    ],
  },
  {
    scene: "bigger server",
    from: 5,
    numbers: { clients: "traffic" },
    lines: [
      { text: "One fix is scaling up: moving to a bigger server." },
      { text: "It works here, but a single machine can only get so big." },
    ],
  },
  {
    scene: "server left out",
    from: 8,
    numbers: { clients: "traffic" },
    lines: [
      { text: "The other fix is scaling out: running several servers side by side." },
      { text: "But clients know only one address, and it leads to the first server. The second gets nothing to do." },
    ],
  },
  {
    scene: "load balancer",
    from: 5,
    numbers: { clients: "traffic" },
    lines: [
      { text: "Sharing out the requests is the job of a load balancer." },
      { text: "It receives every request, and passes each one to one of the servers behind it." },
      { text: "Clients don't know how many servers there are, so you can add one without telling them." },
      {
        text: "The traffic is the same as before: 800 requests a second.",
        numbers: { clients: "traffic", server: "traffic", "server-2": "traffic" },
      },
      { text: "But now each server gets only 400. That's below its capacity, so nothing is dropped." },
      { text: "Each server also has some capacity to spare. That's called headroom, and it covers a small spike." },
    ],
  },
  {
    scene: "one server lost",
    from: 4,
    numbers: { clients: "traffic", server: "dropped" },
    lines: [
      { text: "It doesn't cover losing a server. The one left gets all the traffic, and drops requests again." },
      { text: "The load balancer can't prevent that, because it adds no capacity of its own." },
    ],
  },
  {
    scene: "load balancer",
    from: 5,
    numbers: { clients: "traffic" },
    lines: [
      { text: "The fix also has a price. You pay for the extra server and for the load balancer." },
      { text: "Each request makes one more stop, which adds a little time.", numbers: { clients: "response time" } },
      {
        text: "And the servers share one database. Add enough of them, and it becomes the next bottleneck.",
        numbers: { database: "traffic" },
      },
      {
        text: "So first find the bottleneck, and compare its capacity with the traffic you expect.",
        numbers: { clients: "traffic" },
      },
      { text: "Then add what you need, with some headroom, and look for where the next bottleneck will appear." },
    ],
  },
];
