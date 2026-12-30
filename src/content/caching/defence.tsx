import type { DefenceStep } from "../../course/chapter";
import { Passage } from "../../lesson/Section";
import * as sources from "./sources";

/*
 * The Simulator's results quoted here are checked in caching.test.ts. If the
 * Challenge or the parts change, that test says which numbers to correct here.
 */
export const defence: DefenceStep = {
  title: "Defend your design",
  question:
    "Imagine the newsroom's editor asks why readers may see an article that is a few seconds old. Explain your choices, what they cost, and when you would choose differently.",
  prompts: [
    "What was the bottleneck, and why does a cache deal with it better than more servers or databases?",
    "Why this time to live, and not a shorter or a longer one?",
    "What happens to your design if the cache is suddenly empty?",
  ],
  ModelAnswer: () => (
    <>
      <Passage>
        <p>
          This defends one of the cheapest designs that win: a load balancer, three servers and one shared cache that keeps
          answers for 10 seconds, for $310. Yours may differ and be just as good. Compare the reasoning, not the parts.
        </p>
      </Passage>
      <Passage>
        <h3>The problem</h3>
        <p>
          The database was the bottleneck. It finishes 600 requests a second, but readers send 1,400 once the rush settles,
          and 1,800 at the peak. The same articles are read again and again, so most of those requests ask for something the
          database has just answered. I put a cache beside it to answer the repeats.
        </p>
        <p>
          The servers needed help too. Two of them finish 1,000 a second between them and would drop about 17% of requests,
          so I added a third. All three use the same cache, so each benefits from what the others fetched.
        </p>
      </Passage>
      <Passage sources={[sources.cacheAside]}>
        <h3>Why 10 seconds</h3>
        <p>
          The target sets the limit: no answer more than 10 seconds old. Within it, a longer time to live means less work for
          the database. At 10 seconds the cache answers 78% of requests, and the database is about half busy.
        </p>
        <p>
          Five seconds also wins, and gives fresher news for the same money. But the database is then 84% busy, with little
          room for a bigger story. One second fails: the hit rate is only 26%, and about a quarter of all requests are
          dropped. Thirty seconds would be easy on the database, but too old for readers.
        </p>
      </Passage>
      <Passage>
        <h3>What I decided against</h3>
        <p>
          Giving every server a database of its own also meets the targets, with news that is never old. It costs $450, which
          is $40 over the budget. In a real system, those databases would also have to be kept in step with each other.
        </p>
      </Passage>
      <Passage sources={[sources.coldCaches, sources.cachingChallenges]}>
        <h3>What I gave up</h3>
        <p>
          Readers can see a mistake for up to 10 seconds after it is corrected. The design also depends on its cache now. If
          the cache is emptied during the rush, the database is asked for 233% of its capacity until the cache fills up again.
          If it fails for good, the site does too.
        </p>
        <p>
          In a real system I would limit how many requests may reach the database, and test what happens with the cache
          switched off.
        </p>
      </Passage>
      <Passage sources={[sources.cacheAside, sources.cachingGuidance]}>
        <h3>When I would choose differently</h3>
        <p>
          If corrections had to show at once, I would have the newsroom's software remove an article from the cache whenever it
          is changed, and keep the time to live as a safety net. If every reader saw a page of their own, few requests would
          repeat. A cache would then help little, and I would look at more or bigger databases instead.
        </p>
      </Passage>
    </>
  ),
  checklist: [
    { id: "bottleneck", text: "I named the bottleneck and compared its capacity with the traffic." },
    { id: "repeats", text: "I said why a cache helps here: many requests ask for the same answers." },
    { id: "time-to-live", text: "I justified the time to live against a shorter and a longer one." },
    { id: "staleness", text: "I said who might see an old answer, and why that is acceptable." },
    { id: "cold-cache", text: "I said what happens when the cache is empty or fails." },
    { id: "change", text: "I said what would make me choose a different design." },
  ],
};
