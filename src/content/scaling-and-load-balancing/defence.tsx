import type { DefenceStep } from "../../course/chapter";
import { Passage } from "../../lesson/Section";
import * as sources from "./sources";

/*
 * The Simulator's results quoted here are checked in challenge.test.ts. If the
 * Challenge or the parts change, that test says which numbers to correct here.
 */
export const defence: DefenceStep = {
  title: "Defend your design",
  question:
    "Imagine a teammate asks why you built it this way. Explain your choices, what they cost, and when you would choose differently.",
  prompts: [
    "What was the bottleneck, and how does your design deal with it?",
    "Why this many servers, and not one more or one fewer?",
    "What did you give up, and what could still go wrong?",
  ],
  ModelAnswer: () => (
    <>
      <Passage>
        <p>
          This defends the cheapest design that wins: a load balancer and three servers, for $270. Yours may differ and be
          just as good. Compare the reasoning, not the number of servers.
        </p>
      </Passage>
      <Passage>
        <h3>The problem</h3>
        <p>
          The server was the bottleneck. One server finishes 500 requests a second, but lunchtime traffic peaks at 1,800
          and then settles at 1,300. A queue can't fix that, because traffic never drops back below what one server can
          do. So I scaled out, and added a load balancer because clients can only send requests to one place.
        </p>
      </Passage>
      <Passage>
        <h3>Why three servers</h3>
        <p>
          I sized for the traffic that lasts: 1,300 ÷ 500 is 2.6, so three. Two would cost $50 less but stay
          over capacity, and drop about 13% of requests. Three fall short only at the very top of the peak. Queues hold the
          extra requests for a few seconds, and nothing is dropped.
        </p>
        <p>
          The price is response time. It reaches 325 ms at the worst moment, against 55 ms with four servers. The target
          is 400 ms, so I accepted a slower peak to save $50.
        </p>
      </Passage>
      <Passage sources={[sources.cascadingFailures, sources.elasticBalancing]}>
        <h3>What I gave up</h3>
        <p>
          There is little headroom. If one server fails after the peak, the other two are asked for 130% of their capacity
          and start to fail too. With four servers, losing one leaves this same three-server design, which still meets
          every target. The fourth server buys safety as well as speed.
        </p>
        <p>
          The load balancer is a single point of failure, and so is the database. The simulator never breaks either, but a
          real system would need a spare of each.
        </p>
      </Passage>
      <Passage sources={[sources.processes, sources.scalingPartitioning]}>
        <h3>When I would choose differently</h3>
        <p>
          If an outage at lunchtime costs more than a server, I would pay $320 for four. If traffic kept growing, more
          servers would help only up to 2,000 requests a second. Then the database becomes the bottleneck, and it is harder
          to scale out. Sharing traffic also assumes that the servers are stateless, so sessions have to live somewhere
          shared.
        </p>
      </Passage>
    </>
  ),
  checklist: [
    { id: "bottleneck", text: "I named the bottleneck and compared its capacity with the traffic." },
    { id: "load-balancer", text: "I said why the design needs a load balancer, not only more servers." },
    { id: "server-count", text: "I justified the number of servers against one more and one fewer." },
    { id: "trade-off", text: "I said what I gave up, such as money, response time or headroom." },
    { id: "failure", text: "I said what happens when a part of the design fails." },
    { id: "change", text: "I said what would make me choose a different design." },
  ],
};
