import type { Lesson } from "../../course/chapter";
import { Diagram } from "../../lesson/Diagram";
import { LessonVideo } from "../../lesson/LessonVideo";
import { Passage, Section } from "../../lesson/Section";
import * as sources from "./sources";
// A small file would otherwise be written into the page, where browsers may refuse it as captions.
import captions from "./video/captions.vtt?no-inline";
import video from "./video/video.webm";

/*
 * The Simulator's results quoted here are checked in lesson.test.ts. If the
 * Warm-up or the parts change, that test says which numbers to correct here.
 */
export const lesson: Lesson = {
  title: "Why the client shouldn't wait",
  Text: () => (
    <>
      <WhatWentWrong />
      <WhatAQueueDoes />
      <WhatToTellTheClient />
      <WhenAQueueHelps />
      <HowManyWorkers />
      <WhenItNeverEmpties />
      <WhenAJobFails />
      <WhatItCosts />
      <SeeItMove />
      <WhatTheSimulatorSimplifies />
      <BeforeTheChallenge />
    </>
  ),
};

function WhatWentWrong() {
  return (
    <Section title="What went wrong in the warm-up">
      <Passage
        terms={{
          Job: "Work that a request sets off, and that can be finished after the request is answered.",
          Worker: "A component that does jobs.",
        }}
      >
        <p>
          Each request set off a <dfn>job</dfn>: slower work, such as making a ticket or resizing a photo. The server handed
          it to a <dfn>worker</dfn> and waited until it was done. The client waited with it.
        </p>
        <p>
          That was fine at 50 requests a second. Then a burst brought 400, and the worker can finish only 150. Its waiting
          line grew from about 3.5 seconds and was full just after 8. By the end, 858 of 3,800 requests had failed, and some
          clients had waited almost 7 seconds instead of 240 ms.
        </p>
      </Passage>
      <Diagram
        groups={[
          [{ kind: "server", name: "Server", state: "busy", load: 0.8 }],
          [{ kind: "worker", name: "Worker", state: "failing", load: 2.67 }],
        ]}
        description="A busy server sends jobs straight to one worker, which is dropping them."
        caption="The warm-up during the burst. The server keeps up, but the worker is asked for 267% of its capacity."
      />
      <Passage>
        <p>
          The burst lasted only a few seconds, and the worker had little to do before it and after it. There was time for all
          the work, but not at the moment it arrived.
        </p>
      </Passage>
    </Section>
  );
}

function WhatAQueueDoes() {
  return (
    <Section title="What a queue does">
      <Passage
        terms={{
          Queue: "A component that holds jobs until a worker is free to do them.",
          Asynchronous: "Done later, while whoever asked for it carries on.",
        }}
        sources={[sources.loadLeveling]}
      >
        <p>
          A <dfn>queue</dfn> goes between the server and the worker. The server puts the job in it and answers the client. The
          worker takes jobs out when it has time. The work has become <dfn>asynchronous</dfn>.
        </p>
        <p>
          The burst still arrives, but it lands in the queue. The worker sees a steady flow that never goes over what it can
          finish.
        </p>
      </Passage>
      <Diagram
        groups={[
          [{ kind: "server", name: "Server", state: "busy", load: 0.8 }],
          [{ kind: "queue", name: "Queue", load: 0.19 }],
          [{ kind: "worker", name: "Worker", state: "busy", load: 1 }],
        ]}
        description="A busy server sends jobs to a calm queue, which hands them to a busy worker."
        caption="The same burst with a queue. It holds 1,858 jobs at most, 19% of its room, and the worker is exactly full."
      />
      <Passage>
        <p>
          With the same server and the same worker, nothing is dropped, and every client has an answer in 45 ms. But notice
          what didn't change. The worker still finishes 150 jobs a second. The last job to arrive in the burst is finished
          after about 13 seconds, longer than anyone waited before.
        </p>
        <p>A queue doesn't make work faster. It decides who waits: the job, and not the client.</p>
        <p>
          You have met small queues already. The waiting line that every component has is one, and it works well for a moment
          of extra traffic. The difference is that a client is still waiting for everything in it.
        </p>
      </Passage>
    </Section>
  );
}

function WhatToTellTheClient() {
  return (
    <Section title="What to tell the client">
      <Passage
        terms={{ "202 Accepted": "The HTTP answer that means: I have your request, and will work on it." }}
        sources={[sources.requestReply]}
      >
        <p>
          The server now answers before the work is done, so it can't say "here is your ticket". It says "we have your order".
          In HTTP, that's <dfn>202 Accepted</dfn>. The client then learns the result in one of these ways:
        </p>
        <ul>
          <li>
            <strong>It asks again.</strong> The first answer includes an address where the client can check how the job is
            going.
          </li>
          <li>
            <strong>You tell it.</strong> Send an email, or a message over a connection that stays open.
          </li>
        </ul>
        <p>
          Check the request before you queue it. If the card number is missing, say so at once. Nobody wants to hear about it in
          an email ten minutes later.
        </p>
      </Passage>
    </Section>
  );
}

function WhenAQueueHelps() {
  return (
    <Section title="When a queue helps">
      <Passage sources={[sources.loadLeveling, sources.competingConsumers]}>
        <p>Reach for one when these are true:</p>
        <ul>
          <li>
            <strong>The answer doesn't depend on the work.</strong> "We have your order" is true before the ticket exists. A
            search has nothing to say until it has searched.
          </li>
          <li>
            <strong>Traffic comes in bursts.</strong> If it's low and steady, a queue is one more thing to run, and brings
            little.
          </li>
          <li>
            <strong>The jobs don't depend on each other.</strong> Several workers finish jobs in no fixed order. If the order
            matters, you need a queue that can keep it.
          </li>
        </ul>
        <p>
          There is a second gain. If a worker stops, the server doesn't notice. It keeps adding jobs, and they wait until a
          worker is back.
        </p>
      </Passage>
    </Section>
  );
}

function HowManyWorkers() {
  return (
    <Section title="How many workers to have">
      <Passage sources={[sources.loadLeveling, sources.queueBacklogs]}>
        <p>
          Without a queue, you need enough workers for the busiest moment. With one, you need enough for the average, plus
          some to catch up. How many more depends on how long a job may wait. In the warm-up's burst:
        </p>
        <ul>
          <li>
            <strong>1 worker:</strong> the slowest job takes 12.6 seconds, and the queue is empty about 18 seconds after the
            burst.
          </li>
          <li>
            <strong>2 workers:</strong> the slowest job takes 2.4 seconds, and the queue is empty 2 seconds after the burst.
          </li>
          <li>
            <strong>3 workers:</strong> no job waits at all. They can keep up with the burst itself, so the queue has nothing
            to do.
          </li>
        </ul>
      </Passage>
      <Diagram
        groups={[
          [
            { kind: "queue", name: "1 worker", load: 0.19 },
            { kind: "queue", name: "2 workers", load: 0.07 },
            { kind: "queue", name: "3 workers", load: 0 },
          ],
        ]}
        description="The same queue three times. With one worker it is 19% full, with two it is 7% full, and with three it is empty."
        caption="The queue at its fullest in the same burst, with one, two and three workers."
      />
      <Passage>
        <p>
          So start from the people who are waiting for the result. Ask how late it may be, then pay for the fewest workers
          that manage it.
        </p>
      </Passage>
    </Section>
  );
}

function WhenItNeverEmpties() {
  return (
    <Section title="When the queue never empties">
      <Passage
        terms={{ Backlog: "The jobs that are waiting in a queue." }}
        sources={[sources.queueBacklogs, sources.loadLeveling]}
      >
        <p>
          A queue is for work that arrives early, not for too much work. Suppose the warm-up's traffic stayed at 200 requests a
          second, only 50 more than the worker can finish. After a minute, the <dfn>backlog</dfn> is 3,000 jobs, and a new one
          takes 20 seconds. After 200 seconds the queue is full, and it drops jobs like anything else.
        </p>
        <p>
          The dangerous part is how healthy it looks. Clients get their answers in 45 ms the whole time. So measure how long
          jobs wait, not only how fast you answer, and raise an alarm when that grows.
        </p>
        <p>When a backlog does get out of hand, teams have a few ways out:</p>
        <ul>
          <li>Add workers, as long as whatever the workers use can take the extra load.</li>
          <li>Accept fewer new jobs until the backlog shrinks.</li>
          <li>Set old jobs aside in a second queue, and do the new ones first.</li>
        </ul>
      </Passage>
    </Section>
  );
}

function WhenAJobFails() {
  return (
    <Section title="When a job fails, or runs twice">
      <Passage sources={[sources.visibilityTimeout]}>
        <p>
          A worker can crash halfway through a job. So real queues don't delete a job when a worker takes it. They hide it, and
          delete it only when the worker says it's done. If that takes too long, the job appears again, and another worker takes
          it.
        </p>
      </Passage>
      <Passage
        terms={{ Idempotent: "Safe to do twice: the second time changes nothing." }}
        sources={[sources.atLeastOnce, sources.safeRetries]}
      >
        <p>
          This keeps jobs from getting lost, but sometimes one is done twice. The first worker may have only been slow, or may
          have crashed just after sending the ticket. So make each job <dfn>idempotent</dfn>. Give every order its own number,
          and check whether that order already has a ticket before you make one.
        </p>
      </Passage>
      <Passage
        terms={{ "Dead-letter queue": "A separate queue for jobs that keep failing, so that people can look at them." }}
        sources={[sources.deadLetters, sources.queueBacklogs]}
      >
        <p>
          Some jobs fail every time, because of a bug or bad data. Without a limit, they come back forever and keep workers busy.
          After a few tries, move them to a <dfn>dead-letter queue</dfn>. Raise an alarm when anything arrives there, fix the
          cause, then try those jobs again.
        </p>
      </Passage>
    </Section>
  );
}

function WhatItCosts() {
  return (
    <Section title="What it costs">
      <Passage sources={[sources.queuePricing, sources.loadLeveling]}>
        <p>
          <strong>Money.</strong> In the simulator, a queue costs 30, so the warm-up's design goes from 90 to 120. Three workers
          without a queue would cost more. Real queues are often charged by the number of requests to them.
        </p>
        <p>
          <strong>Certainty.</strong> When the client gets its answer, the work isn't done yet, and it can still fail. Someone
          has to be told when it does.
        </p>
        <p>
          <strong>A promise to keep.</strong> Once you have said "we have your order", you can't lose it. The queue has to store
          its jobs safely, so that they survive a crash.
        </p>
      </Passage>
    </Section>
  );
}

function SeeItMove() {
  return (
    <Section title="See it all in motion">
      <LessonVideo
        src={video}
        captions={captions}
        title="a queue before the workers"
        caption="The bursts here are timed a little differently from the warm-up's, to leave time to explain. Watch how long a job takes, as well as how fast clients get an answer."
      />
    </Section>
  );
}

function WhatTheSimulatorSimplifies() {
  return (
    <Section title="What the simulator simplifies">
      <Passage sources={[sources.competingConsumers, sources.queueBacklogs]}>
        <p>The simulator keeps the ideas and leaves out much of the mess. In real systems:</p>
        <ul>
          <li>
            <strong>Jobs fail and run twice.</strong> Here every job that a worker takes is finished once.
          </li>
          <li>
            <strong>Jobs differ.</strong> Here each one takes the same time. In real life a few slow ones can hold up many quick
            ones, so teams sometimes give them a queue of their own.
          </li>
          <li>
            <strong>Workers use other things.</strong> Their jobs often need a database or an outside service. Add too
            many workers, and the bottleneck moves there.
          </li>
          <li>
            <strong>Workers come and go.</strong> Here you choose a number for the whole run. Many teams add workers when the
            queue grows, and remove them when it's empty.
          </li>
        </ul>
      </Passage>
    </Section>
  );
}

function BeforeTheChallenge() {
  return (
    <Section title="Before the challenge">
      <Passage>
        <p>Three questions will help with the next design, and with most real queues:</p>
        <ul>
          <li>What can you tell the client before the work is done?</li>
          <li>How late may the result be, and how many workers does that take?</li>
          <li>Can the workers finish more than arrives on average, so that the queue empties?</li>
        </ul>
      </Passage>
    </Section>
  );
}
