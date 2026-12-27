import type { Lesson } from "../../course/chapter";
import { Diagram } from "../../lesson/Diagram";
import { LessonVideo } from "../../lesson/LessonVideo";
import { Passage, Section } from "../../lesson/Section";
import * as sources from "./sources";
// A small file would otherwise be written into the page, where browsers may refuse it as captions.
import captions from "./video/captions.vtt?no-inline";
import video from "./video/video.webm";

/*
 * The Simulator's results quoted here are checked in warm-up.test.ts. If the
 * Warm-up or the parts change, that test says which numbers to correct here.
 */
export const lesson: Lesson = {
  title: "Why one server wasn't enough",
  Text: () => (
    <>
      <WhatWentWrong />
      <WhenToAddServers />
      <WhatALoadBalancerDoes />
      <WhatTheyCost />
      <SeeItMove />
      <WhatTheSimulatorSimplifies />
      <BeforeTheChallenge />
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
          The database stayed calm throughout. The server was the <dfn>bottleneck</dfn>, so a database with more
          capacity would have saved none of the dropped requests.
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
          To work out how many servers you need, divide the traffic you expect to last by the capacity of one server, then
          round up. For the warm-up, 800 ÷ 500 is 1.6, so two servers. A brief peak above that can wait in
          the queues, as long as they empty soon enough for you.
        </p>
        <p>
          Rounding up leaves two servers at 80% each. That spare 20% is <dfn>headroom</dfn>. It covers a small spike, but
          not the loss of a server: the one left would be back at 160%. Where failure is costly, teams run more
          than the traffic needs, so that the rest can cope when some are lost.
        </p>
      </Passage>
    </Section>
  );
}

function WhatALoadBalancerDoes() {
  return (
    <Section title="What a load balancer does">
      <Passage
        terms={{ "Load balancer": "A component that receives every request and passes each one to one of several servers." }}
        sources={[sources.frontendBalancing]}
      >
        <p>
          A second server doesn't help if nobody sends it anything. Clients know one address, and it leads to the first
          server.
        </p>
        <p>
          A <dfn>load balancer</dfn> takes over that address and shares the requests between the servers behind it.
          Clients don't know how many servers there are, so you can add or remove one without telling them.
        </p>
      </Passage>
      <Diagram
        groups={[
          [{ kind: "client", name: "Clients" }],
          [{ kind: "load-balancer", name: "Load balancer", load: 0.16 }],
          [
            { kind: "server", name: "Server", state: "busy", load: 0.8 },
            { kind: "server", name: "Server 2", state: "busy", load: 0.8 },
          ],
          [{ kind: "database", name: "Database", load: 0.4 }],
        ]}
        description="Clients send requests to a load balancer, which shares them between two servers. Both servers are busy but keeping up, and they use the same database."
        caption="The warm-up's traffic, shared between two servers. Every request is answered, in 55 ms."
      />
      <Passage
        terms={{
          "Round robin": "Giving each server the next request in turn.",
          "Least connections": "Giving the next request to the server with the fewest in progress.",
        }}
        sources={[sources.nginxBalancing]}
      >
        <p>
          The simplest way to share is <dfn>round robin</dfn>: first server, second server, first again. It works well when
          requests take about the same time. When some take much longer, <dfn>least connections</dfn> is fairer, because a
          server stuck on slow work gets less of the new work.
        </p>
      </Passage>
      <Passage
        terms={{ "Health check": "A regular test of whether a server can still answer." }}
        sources={[sources.elasticBalancing]}
      >
        <p>
          A load balancer can also run a <dfn>health check</dfn> on each server. When a server stops answering, the load
          balancer sends requests only to the healthy ones until it recovers.
        </p>
      </Passage>
    </Section>
  );
}

function WhatTheyCost() {
  return (
    <Section title="What they cost">
      <Passage sources={[sources.balancerPricing]}>
        <p>
          <strong>Money.</strong> In the simulator, a server costs 50 and a load balancer 30. Adding one of each takes the
          warm-up's design from 140 to 220. Real prices build up over time. AWS, for example, charges for every
          hour a load balancer runs, busy or not, plus an amount for the traffic it handles.
        </p>
        <p>
          <strong>Time.</strong> Each request makes one more stop. Here that adds 5 ms.
        </p>
      </Passage>
      <Diagram
        groups={[
          [{ kind: "client", name: "Clients" }],
          [{ kind: "load-balancer", name: "Load balancer", load: 0.16 }],
          [{ kind: "server", name: "Server", state: "failing", load: 1.6 }],
          [{ kind: "database", name: "Database", load: 0.25 }],
        ]}
        description="Clients send requests to a load balancer with only one server behind it. The server is still dropping requests."
        caption="A load balancer adds no capacity of its own. With one server behind it, you pay 30 more and drop just as many requests."
      />
      <Passage
        terms={{ Stateless: "Keeping nothing between requests that another server would need." }}
        sources={[sources.processes]}
      >
        <p>
          <strong>Changes to your code.</strong> A client's next request may reach a different server. If you keep
          sessions or uploaded files on one server, the others can't see them. Servers that share traffic should
          be <dfn>stateless</dfn>, with anything worth keeping in a database or another shared store.
        </p>
      </Passage>
      <Passage
        terms={{ "Single point of failure": "A part that takes the whole system down when it fails." }}
        sources={[sources.elasticBalancing, sources.scalingPartitioning]}
      >
        <p>
          <strong>New weak spots.</strong> Every request now goes through the load balancer, so a lone one is
          a <dfn>single point of failure</dfn>. Real setups run more than one, often in separate data centres.
        </p>
        <p>
          The servers also share one database. Add enough of them and the database becomes the next bottleneck, and a
          database is harder to scale out, because its data has to be split up or kept in step between machines.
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
        title="from one server to several"
        caption="The warm-up's traffic climbs more slowly here, to leave time to explain. Watch where requests wait, and where they're dropped."
      />
    </Section>
  );
}

function WhatTheSimulatorSimplifies() {
  return (
    <Section title="What the simulator simplifies">
      <Passage sources={[sources.handlingOverload, sources.loadShedding]}>
        <p>The simulator keeps the ideas and leaves out much of the mess. In real systems:</p>
        <ul>
          <li>
            <strong>Requests differ.</strong> Some need far more work than others. Here they all cost the same.
          </li>
          <li>
            <strong>Servers slow down under strain.</strong> Past their limit they can finish less than before. Here a server
            keeps finishing 500 requests a second, however many are waiting.
          </li>
          <li>
            <strong>Traffic is rarely shared perfectly.</strong> Here every server gets exactly the same amount.
          </li>
        </ul>
      </Passage>
      <Diagram
        groups={[
          [{ kind: "load-balancer", name: "Load balancer", load: 0.16 }],
          [
            { kind: "server", name: "Server", state: "calm", load: 0.5 },
            { kind: "server", name: "Server 2", state: "overloaded", load: 1.1 },
          ],
        ]}
        description="A load balancer with two servers behind it. One server is calm and the other is overloaded."
        caption="What can happen outside the simulator: one server gets the slow requests and struggles while the other has room."
      />
      <Passage sources={[sources.cascadingFailures, sources.autoscaling]}>
        <ul>
          <li>
            <strong>Clients give up and try again.</strong> Retries add even more traffic, which can keep a struggling system
            down. Here each request is sent once, and even a very late answer counts as a success.
          </li>
          <li>
            <strong>Servers crash, and new ones take time to start.</strong> Here every component works from the first
            second to the last.
          </li>
          <li>
            <strong>Prices and capacities vary.</strong> The numbers here are made up to be easy to compare. To learn what your
            own servers can take, send them more and more test traffic until they struggle.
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
        <p>Three questions will help with the next design, and with most real ones:</p>
        <ul>
          <li>Which component is the bottleneck?</li>
          <li>Does traffic pass its capacity for a moment, or does it stay there?</li>
          <li>What does the fix cost, and where does the next bottleneck appear?</li>
        </ul>
      </Passage>
    </Section>
  );
}
