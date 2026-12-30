import type { DefenceStep } from "../../course/chapter";
import { Passage } from "../../lesson/Section";
import * as sources from "./sources";

/*
 * The Simulator's results quoted here are checked in queues.test.ts. If the
 * Challenge or the parts change, that test says which numbers to correct here.
 */
export const defence: DefenceStep = {
  title: "Defend your design",
  question:
    "Imagine the concert's organiser asks why fans don't get their ticket the moment they order. Explain your choices, what they cost, and when you would choose differently.",
  prompts: [
    "What was the bottleneck, and why does a queue deal with it better than more workers?",
    "Why this number of workers, and not one fewer or one more?",
    "What does a fan see between the order and the ticket, and what if making the ticket fails?",
  ],
  ModelAnswer: () => (
    <>
      <Passage>
        <p>
          This defends the cheapest design that wins: a load balancer, two servers, a queue and three workers, for $280. Yours
          may differ and be just as good. Compare the reasoning, not the parts.
        </p>
      </Passage>
      <Passage>
        <h3>The problem</h3>
        <p>
          Making tickets was the bottleneck. A worker finishes 150 a second, but at the peak fans send 900 orders a second. While
          the servers waited for the workers, the fans waited too, and orders were dropped.
        </p>
        <p>
          The peak lasts only a few seconds, and a fan doesn't need the ticket at once. They need to know that the order went
          through. So the servers put each order in a queue and answer in 50 ms, and the workers make the tickets as fast as
          they can.
        </p>
        <p>
          The first server also needed help. Alone, it would drop about 18% of orders, because it finishes 500 a second. Two of
          them are 90% busy at the peak.
        </p>
      </Passage>
      <Passage sources={[sources.loadLeveling]}>
        <h3>Why three workers</h3>
        <p>
          The target sets the limit: every ticket within 10 seconds. Three workers finish 450 a second, only half of the peak.
          The queue grows to 4,075 orders, and the slowest ticket takes 9.3 seconds. About 15 seconds after the rush, the queue
          is empty again.
        </p>
        <p>
          Two workers would save $40, but the slowest ticket would take 20 seconds. Four would bring it down to 4.2 seconds, for
          $40 more. That's a fair price if fans are impatient, but nobody asked for it.
        </p>
      </Passage>
      <Passage>
        <h3>What I decided against</h3>
        <p>
          Without a queue, there have to be enough workers for the peak itself. That takes six servers with a worker each, for
          $570, which is $200 over the budget. Most of them would have nothing to do once the rush is over.
        </p>
      </Passage>
      <Passage sources={[sources.queueBacklogs, sources.atLeastOnce, sources.deadLetters]}>
        <h3>What I gave up</h3>
        <p>
          A fan hears "we have your order" before the ticket exists, so making it can still fail afterwards. I would try failed
          jobs again, set aside the ones that keep failing, and tell those fans. A job can also run twice, so I would check that
          an order doesn't already have a ticket before making one.
        </p>
        <p>
          There is little room to spare. With one of the three workers gone, the slowest ticket takes 20 seconds. The servers
          would still answer just as fast, so I would measure how long orders wait, and raise an alarm when that grows.
        </p>
      </Passage>
      <Passage sources={[sources.loadLeveling, sources.requestReply]}>
        <h3>When I would choose differently</h3>
        <p>
          If fans had to see their seat before they paid, the answer would depend on the work, and a queue behind the answer
          wouldn't do. If orders stayed at 900 a second, a queue would only fill up, and I would need six workers anyway. And if
          I couldn't tell how big the rush would be, I would add workers automatically as the queue grows.
        </p>
      </Passage>
    </>
  ),
  checklist: [
    { id: "bottleneck", text: "I named the bottleneck and compared its capacity with the traffic." },
    { id: "later", text: "I said why the work can happen after the answer." },
    { id: "workers", text: "I justified the number of workers against one fewer and one more." },
    { id: "client", text: "I said what the fan is told, and when." },
    { id: "failure", text: "I said what happens when a job fails or runs twice." },
    { id: "change", text: "I said what would make me choose a different design." },
  ],
};
