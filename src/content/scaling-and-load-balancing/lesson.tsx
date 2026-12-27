import type { Lesson } from "../../course/chapter";
import { Diagram } from "../../lesson/Diagram";
import { Passage, Section } from "../../lesson/Section";
import * as sources from "./sources";

/*
 * Every number about the Simulator is checked in warm-up.test.ts. If the
 * Warm-up or the parts change, that test says which numbers to correct here.
 */
export const lesson: Lesson = {
  title: "Why one server wasn't enough",
  Text: () => (
    <>
      <WhatWentWrong />
      <WhenToAddServers />
    </>
  ),
};

function WhatWentWrong() {
  return (
    <Section title="What went wrong in the warm-up">
      <Passage terms={{ Capacity: "The most requests a component can finish each second." }}>
        <p>
          The warm-up started with one server, which could finish 500 requests a second. That was its <dfn>capacity</dfn>.
          Then traffic climbed to 800.
        </p>
        <p>Every second, 300 more requests arrived than the server could finish. They had to go somewhere.</p>
      </Passage>
      <Diagram
        groups={[
          [{ kind: "client", name: "Clients" }],
          [{ kind: "server", name: "Server", state: "failing", load: 1.6 }],
          [{ kind: "database", name: "Database", load: 0.25 }],
        ]}
        description="Clients send requests to one server, which is dropping requests. The server uses one database, which is calm."
        caption="The end of the warm-up. The server is asked for 160% of its capacity, while the database is only a quarter busy."
      />
      <Passage
        terms={{ Queue: "Requests that have arrived and are waiting for their turn." }}
        sources={[sources.cascadingFailures]}
      >
        <p>
          At first the extra requests waited in a <dfn>queue</dfn>. Traffic passed the server's capacity after about 3
          seconds, and from then on the queue kept growing. Each request had to wait for the ones ahead of it, so the
          response time rose from 50 ms to about 2 seconds.
        </p>
        <p>
          A queue can't grow forever, because waiting requests use memory. Just before 8 seconds it was full, and the
          server started to drop requests. By the end, 2,135 of 10,170 had failed.
        </p>
      </Passage>
      <Passage
        terms={{
          Timeout: "How long a client waits for an answer before it gives up.",
          Bottleneck: "The component that reaches its limit first, and so holds back the whole system.",
        }}
        sources={[sources.loadShedding]}
      >
        <p>
          Notice the order: slow first, then broken. In real systems the slow part already does harm, because clients
          have a <dfn>timeout</dfn>. An answer that arrives after it is no use to anyone.
        </p>
        <p>
          The database stayed calm throughout. The server was the <dfn>bottleneck</dfn>, so a faster database would have
          changed nothing.
        </p>
      </Passage>
    </Section>
  );
}

function WhenToAddServers() {
  return (
    <Section title="When to add servers">
      <Passage sources={[sources.cascadingFailures]}>
        <p>
          Compare the traffic with the capacity. If traffic goes over it for a moment, a queue can hold the extra
          requests and catch up afterwards. If traffic stays over it, the queue only delays the failure. You need more
          capacity.
        </p>
      </Passage>
      <Diagram
        groups={[
          [
            { kind: "server", name: "450 a second", state: "busy", load: 0.9 },
            { kind: "server", name: "800 a second", state: "failing", load: 1.6 },
          ],
        ]}
        description="The same server twice. At 450 requests a second it is busy. At 800 it is dropping requests."
        caption="The same server at two levels of traffic. The time to act is while it's busy, before it fails."
      />
      <Passage
        terms={{
          "Scaling up": "Replacing a machine with a bigger one. Also called vertical scaling.",
          "Scaling out": "Adding more machines that share the work. Also called horizontal scaling.",
        }}
        sources={[sources.autoscaling, sources.concurrency, sources.scalingPartitioning]}
      >
        <p>
          There are two ways to get more capacity. <dfn>Scaling up</dfn> means moving to a bigger server. Your code can
          stay the same, but the move can mean some downtime, and a single machine can only get so big.
        </p>
        <p>
          <dfn>Scaling out</dfn> means running several servers side by side. You can keep adding them as traffic grows,
          and losing one doesn't have to take everything down.
        </p>
      </Passage>
      <Passage
        terms={{ Headroom: "Spare capacity kept free for spikes and failures." }}
        sources={[sources.cascadingFailures, sources.autoscaling]}
      >
        <p>
          To work out how many servers you need, divide the highest traffic you expect by the capacity of one server, then
          round up. For the warm-up, 800 ÷ 500 is 1.6, so two servers.
        </p>
        <p>
          Rounding up leaves two servers at 80% each. That spare 20% is <dfn>headroom</dfn>. It covers a small spike, but
          not the loss of a server: the one left would be back at 160%. Where failure is costly, teams add one or two
          servers beyond what the traffic needs.
        </p>
      </Passage>
    </Section>
  );
}
