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
  title: "Why more servers wouldn't help",
  Text: () => (
    <>
      <WhatWentWrong />
      <WhatACacheDoes />
      <WhenACacheHelps />
      <HowLongToKeepAnAnswer />
      <WhenTheDataChanges />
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
      <Passage>
        <p>
          This time the servers coped. Two of them shared 900 requests a second and were 90% busy. But every request also
          needed the database, and it could finish only 600 a second.
        </p>
        <p>
          Its queue started to grow after about 3.5 seconds and was full at 8. By the end, 2,071 of 11,365 requests had
          failed, and an answer took almost 1.8 seconds instead of 105 ms.
        </p>
      </Passage>
      <Diagram
        groups={[
          [
            { kind: "server", name: "Server", state: "busy", load: 0.9 },
            { kind: "server", name: "Server 2", state: "busy", load: 0.9 },
          ],
          [{ kind: "database", name: "Database", state: "failing", load: 1.5 }],
        ]}
        description="Two busy servers send requests to one database, which is dropping requests."
        caption="The end of the warm-up. The bottleneck has moved from the servers to the database, which is asked for 150% of its capacity."
      />
      <Passage>
        <p>
          More servers would change nothing. They would pass on the same 900 requests, and the database would drop just as
          many. The way out is to ask the database for less.
        </p>
      </Passage>
    </Section>
  );
}

function WhatACacheDoes() {
  return (
    <Section title="What a cache does">
      <Passage
        terms={{
          Cache: "A fast store that keeps copies of answers, so they don't have to be worked out again.",
          Hit: "A request whose answer is in the cache.",
          Miss: "A request whose answer isn't in the cache, so it has to come from the database.",
        }}
        sources={[sources.cacheAside, sources.cachingStrategies]}
      >
        <p>
          Many requests ask for something that was fetched a moment ago. A <dfn>cache</dfn> keeps those answers close by. The
          server looks there first:
        </p>
        <ul>
          <li>
            On a <dfn>hit</dfn>, it uses the answer. The database never hears about the request.
          </li>
          <li>
            On a <dfn>miss</dfn>, it asks the database, puts a copy of the answer in the cache, and then replies.
          </li>
        </ul>
        <p>
          This is called the cache-aside pattern, because the cache sits beside the database, not in front of it. That's why
          each server in the simulator connects to both.
        </p>
      </Passage>
      <Diagram
        groups={[
          [
            { kind: "server", name: "Server", state: "busy", load: 0.9 },
            { kind: "server", name: "Server 2", state: "busy", load: 0.9 },
          ],
          [
            { kind: "cache", name: "Cache", load: 0.09 },
            { kind: "database", name: "Database", load: 0.15 },
          ],
        ]}
        description="Two busy servers each connect to a cache and a database. The cache and the database are both calm."
        caption="The warm-up's traffic with a cache that keeps answers for 10 seconds. The database is down from 150% of its capacity to 15%."
      />
      <Passage terms={{ "Hit rate": "The share of requests that are hits." }} sources={[sources.cachingChallenges]}>
        <p>
          The number to watch is the <dfn>hit rate</dfn>. Here it reaches 90%, so only 90 of the 900 requests a second still
          go to the database. Answers are faster too: 53 ms on average, because reading a copy takes far less time than
          asking the database.
        </p>
        <p>
          Both servers use the same cache, so an answer that one of them fetched helps the other. If each had its own, the
          database could be asked for everything twice.
        </p>
      </Passage>
    </Section>
  );
}

function WhenACacheHelps() {
  return (
    <Section title="When a cache helps">
      <Passage sources={[sources.cachingChallenges, sources.cacheAside]}>
        <p>A cache is worth its trouble when these are true:</p>
        <ul>
          <li>
            <strong>Requests repeat.</strong> If every client asks for something different, almost nothing is a hit, and the
            cache is one more stop on the way.
          </li>
          <li>
            <strong>Data is read much more than it changes.</strong> A news article is read thousands of times and corrected
            once or twice.
          </li>
          <li>
            <strong>A slightly old answer is acceptable.</strong> That's fine for an article or a product page. It isn't for
            the bank balance you check before a payment.
          </li>
        </ul>
        <p>
          Be careful with private data. If a cache gives one person's answer to another, it leaks. Either don't cache such
          answers, or store them under a name that includes who they belong to.
        </p>
      </Passage>
    </Section>
  );
}

function HowLongToKeepAnAnswer() {
  return (
    <Section title="How long to keep an answer">
      <Passage
        terms={{
          "Time to live": "How long a cache may keep an answer before it has to be fetched again. Often shortened to TTL.",
          Stale: "Out of date: the data has changed since the copy was made.",
        }}
        sources={[sources.cachingChallenges, sources.cachingStrategies]}
      >
        <p>
          A copy doesn't change when the original does. So each one gets a <dfn>time to live</dfn>, and once that has passed,
          the next request fetches a new copy. Until then, the answer may be <dfn>stale</dfn>.
        </p>
      </Passage>
      <Passage sources={[sources.cacheAside, sources.cachingGuidance]}>
        <p>
          The choice pulls in two directions. In the warm-up, clients ask for 1,000 different answers, so each one is wanted
          about once a second:
        </p>
        <ul>
          <li>
            <strong>1 second:</strong> most answers are thrown away before they are used again. The hit rate is 47%, and the
            database is still 79% busy.
          </li>
          <li>
            <strong>10 seconds:</strong> each answer is used about nine more times before it goes. The hit rate is 90%.
          </li>
          <li>
            <strong>60 seconds:</strong> the hit rate is 98%, but a correction can take a whole minute to reach everyone.
          </li>
        </ul>
      </Passage>
      <Diagram
        groups={[
          [
            { kind: "database", name: "1 second", state: "busy", load: 0.79 },
            { kind: "database", name: "10 seconds", load: 0.15 },
            { kind: "database", name: "60 seconds", load: 0.03 },
          ],
        ]}
        description="The same database three times. With a time to live of 1 second it is busy. With 10 seconds and with 60 seconds it is calm."
        caption="The warm-up's database with three times to live. Most of the relief comes early."
      />
      <Passage>
        <p>
          Notice how little the last step gains. Going from 1 to 10 seconds saves the database 384 requests a second. Going
          from 10 to 60 saves only another 74.
        </p>
        <p>
          So start from the people who use the answer. Ask how old it may be, and treat that as the most you can choose. Then
          check that the hit rate is high enough for the database to cope.
        </p>
      </Passage>
    </Section>
  );
}

function WhenTheDataChanges() {
  return (
    <Section title="When the data changes">
      <Passage
        terms={{ Invalidate: "Remove a copy from the cache because the original has changed." }}
        sources={[sources.cacheAside, sources.cachingGuidance]}
      >
        <p>
          You don't have to wait for the time to live. When your own code changes something, it can <dfn>invalidate</dfn> the
          copy, so that the next request fetches the new version.
        </p>
        <p>
          Order matters: change the database first, then remove the copy. The other way round, a request that arrives in
          between fetches the old version and puts it straight back.
        </p>
        <p>
          Keep a time to live as well. It limits the damage when an invalidation goes missing, or when something other than
          your code changes the data.
        </p>
      </Passage>
      <Passage
        terms={{ "Write-through": "Updating the cache and the database together, on every change." }}
        sources={[sources.cachingStrategies]}
      >
        <p>
          Another way is <dfn>write-through</dfn>, where each change goes to the cache and the database together. Reads are
          then up to date, but every write takes longer, and the cache fills with things that may never be asked for.
        </p>
      </Passage>
    </Section>
  );
}

function WhatItCosts() {
  return (
    <Section title="What it costs">
      <Passage sources={[sources.cachePricing, sources.cachingStrategies]}>
        <p>
          <strong>Money.</strong> In the simulator, a cache costs 40, so the warm-up's design goes from 220 to 260. Real ones
          are often charged by the hour, for the memory they have.
        </p>
        <p>
          <strong>Time, on a miss.</strong> Asking the cache first adds a stop. Here that's 2 ms, and hits more than make up
          for it.
        </p>
      </Passage>
      <Passage
        terms={{ "Cold cache": "A cache that is empty or nearly so, for example after a restart." }}
        sources={[sources.coldCaches, sources.cachingChallenges]}
      >
        <p>
          <strong>A new dependence.</strong> This is the big one. Once a cache takes most of the load, the database may no
          longer manage without it. If it restarts as a <dfn>cold cache</dfn>, or fails, every request goes to the database at
          once.
        </p>
      </Passage>
      <Diagram
        groups={[
          [
            { kind: "server", name: "Server", state: "busy", load: 0.9 },
            { kind: "server", name: "Server 2", state: "busy", load: 0.9 },
          ],
          [
            { kind: "cache", name: "Empty cache", load: 0.09 },
            { kind: "database", name: "Database", state: "failing", load: 1.5 },
          ],
        ]}
        description="Two busy servers connect to an empty cache and to a database that is dropping requests."
        caption="A cache that is suddenly empty at full traffic. Until it fills up, the database is back where it was in the warm-up."
      />
      <Passage sources={[sources.coldCaches, sources.cachingChallenges]}>
        <p>Teams prepare for that in a few ways:</p>
        <ul>
          <li>Let traffic back in slowly, so that the cache fills before the full load arrives.</li>
          <li>Limit how many requests may go to the database, and turn the rest away.</li>
          <li>Test the system with the cache switched off, to know what will happen.</li>
        </ul>
      </Passage>
      <Passage
        terms={{ "Thundering herd": "Many requests that miss the same answer at the same moment, and all go to the database for it." }}
        sources={[sources.cachingChallenges]}
      >
        <p>
          The same thing happens on a small scale each time a very popular answer runs out. All the requests for it miss at
          once, which is called a <dfn>thundering herd</dfn>. The usual cure is to let one request fetch the answer while the
          others wait for it.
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
        title="a cache beside the database"
        caption="The warm-up's traffic climbs more slowly here, to leave time to explain. Watch how many requests still reach the database."
      />
    </Section>
  );
}

function WhatTheSimulatorSimplifies() {
  return (
    <Section title="What the simulator simplifies">
      <Passage sources={[sources.keyEviction, sources.cachingChallenges]}>
        <p>The simulator keeps the ideas and leaves out much of the mess. In real systems:</p>
        <ul>
          <li>
            <strong>Some answers are far more popular than others.</strong> Here every one is asked for equally often. Real
            traffic usually has favourites, which makes a small cache surprisingly useful.
          </li>
          <li>
            <strong>Caches run out of room.</strong> A full one has to throw something away, often whatever was used least
            recently. Here there is room for everything.
          </li>
          <li>
            <strong>Data changes, and code invalidates it.</strong> Here every request only reads, and answers leave the
            cache only when their time is up.
          </li>
          <li>
            <strong>Caches fail.</strong> Here the cache starts empty but never loses its answers during a run.
          </li>
          <li>
            <strong>There are caches everywhere.</strong> Browsers, content delivery networks and databases keep copies too.
            The same questions apply to each of them.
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
        <p>Three questions will help with the next design, and with most real caches:</p>
        <ul>
          <li>How old may an answer be before it does harm?</li>
          <li>With that time to live, how many requests still reach the database, and can it finish them?</li>
          <li>What happens when the cache is empty?</li>
        </ul>
      </Passage>
    </Section>
  );
}
