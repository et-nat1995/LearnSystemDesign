# Which topics does the course need, and in what order?

Research for [issue 66](https://github.com/et-nat1995/LearnSystemDesign/issues/66). Sources read December 2026. Numbers in brackets point to the list at the end.

## Short answer

Keep a three-Chapter trunk (scaling and load balancing, caching, queues), then open four branches: **Data**, **Reliability**, **Real-time and events**, and **Delivery**. The Simulator can show nine further topics as a Warm-up and Challenge. The cheapest of them need one new idea each: reads against writes (replicas), a failure partway through a run (failover), or a request limit (rate limiting).

The grouping, the dependency arrows and the Simulator judgements are this research's own synthesis. Sources support the individual topics and some of the ordering, as noted below. No source draws this graph.

## What exists today

- **Written:** scaling and load balancing, caching. **Being built:** queues and Workers ([issue 52](https://github.com/et-nat1995/LearnSystemDesign/issues/52)), with Replicas and sharding, Handling failure and Rate limiting listed there as coming soon.
- **Components on `main`:** Clients, Load balancer, Server, Cache, Database, each with capacity, delay, cost and a waiting limit; the Cache also has a Time to live.
- **Targets:** slowest response time, error rate, stalest answer.
- **Limits of the engine** (`src/engine/`): steady flow rather than single requests; no failures or retries; no difference between reads and writes; every answer asked for equally often; a server uses one database; loops are refused; no distance between Components.

## What the sources agree on

- **Interview guides and courses** cover much the same core: load balancing, caching, databases (replication, sharding, SQL or NoSQL), asynchronous work, communication protocols, availability and consistency [1][2][3].
- **A worked build-up order** grows one server in this sequence: separate database, load balancer, database replication, cache, content delivery network (CDN), stateless servers, several data centres, message queue, monitoring, database sharding [4].
- **Reads before writes, cheap before complex.** Scale reads by tuning the database, then read replicas, then external caches [5]. Scale writes on one database for as long as possible before sharding, then queues and load shedding, then batching [6].
- **Sharding comes late.** It adds permanent complexity, and replicas and caches should be tried first when reads are the problem [7].
- **Theory courses** build from communication to consensus, then consistency, then distributed transactions [8]. That is too deep for this Learner's early Chapters, but it fixes the order at the far end of the Data branch.
- **Common interview patterns:** real-time updates, long-running tasks, contention, scaling reads, scaling writes, large files, multi-step processes, proximity search [9].

## Topics, dependencies and Simulator fit

Fit: **Yes** = a Warm-up can visibly fail and a Challenge can score the fix. **Partly** = only one slice of the topic can be shown. **No** = Lesson material. Component names below are proposals.

| # | Topic | Needs | Fit | New Components or properties | Sources |
|---|---|---|---|---|---|
| 1 | Scaling and load balancing | - | Done | - | [1][4] |
| 2 | Caching | 1 | Done | - | [1][4] |
| 3 | Queues and Workers | 1 | Planned | Queue, Worker, Job time Target | [1][9][10] |
| 4 | Read replicas | 1, 2 (Stale) | Yes | Read replica (lag); traffic has a share of writes; replicas add to the stalest answer | [1][4][11] |
| 5 | Sharding and consistent hashing | 4 | Yes | Database shards, each with a share of keys; uneven traffic (a hot key); shard key choice | [6][7] |
| 6 | Data models and indexes | 4 | Partly | Database property: index (faster reads, slower writes) | [1][2][5] |
| 7 | Consistency, CAP, quorums | 4, 9 | Partly | A broken link between replicas during a run; read and write counts | [1][2][8] |
| 8 | Transactions and contention | 7 | No | Needs single requests that collide | [9] |
| 9 | Redundancy and failover | 1; 4 for databases | Yes | A Component fails partway through a run; health check on the Load balancer; standby Database | [1][4][11] |
| 10 | Timeouts, retries, circuit breakers | 9 | Yes | Retry count and backoff on Server; circuit breaker switch | [12][13] |
| 11 | Idempotency and delivery guarantees | 3, 10 | No | Needs single requests | [12][14] |
| 12 | Rate limiting and load shedding | 1, 10 | Yes | Rate limiter (limit); a second, greedy set of Clients; error rate per set of Clients | [6][15][20] |
| 13 | Consensus and leader election | 7, 9 | No | Lesson only | [8][16] |
| 14 | Publish and subscribe, event streams | 3 | Yes | Topic that copies each Job to every group of Workers | [1][14] |
| 15 | Real-time updates (polling, SSE, WebSockets) | 14; 5 | Yes | Open connections as a second capacity on Server; a push setting; a freshness Target | [3][9][17] |
| 16 | CDN and file storage | 2 | Yes | CDN, File storage; traffic has a share of file requests with a size | [1][4][18] |
| 17 | Several regions | 4, 9, 16 | Partly | Clients and Components have a region; delay between regions | [4][19] |
| 18 | Estimates and latency numbers | - | No | Put a little in every Lesson | [1][21] |
| 19 | Networking, DNS, API design | - | No | Assume it; recap where needed | [1][2][3] |
| 20 | Monitoring and service level objectives | 1 | No | The Targets already introduce the idea | [4][22] |

Left for later: search indexes, proximity search, batch and stream processing, microservices and API gateways, security, multi-step workflows [1][3][9].

## Proposed order

```text
Trunk:        Scaling and load balancing -> Caching -> Queues

Data:         Read replicas -> Sharding -> Consistency (Lesson-heavy)
Reliability:  Failover -> Retries and circuit breakers -> Rate limiting
Real-time:    Publish and subscribe -> Real-time updates
Delivery:     CDN and file storage -> Several regions
```

Cross-branch gates:

- **Real-time updates** also needs Sharding, because pushing to the right server leans on consistent hashing [17].
- **Several regions** also needs Read replicas and Failover.
- **Failover** can open straight after the trunk if its first Challenge fails only a Server. A failing Database needs Read replicas first.

Changes to the current plan:

1. Split "Replicas and sharding" into two Chapters. Each has its own failure to show and its own Component, and the sources treat sharding as the later, costlier step [6][7].
2. Keep "Handling failure" before "Rate limiting", as already listed, and put retries between them: unchecked retries deepen an overload [12].
3. Topics 8, 11 and 13 should not become Chapters, since a Chapter ends in a Challenge the Simulator has to judge.

## Simulator work, cheapest first

These sizes are rough judgements from reading `src/engine/`, not estimates from a trial build.

| Engine change | Unlocks | Rough size |
|---|---|---|
| A second set of Clients with its own traffic and error rate; a Rate limiter | 12 | Small: several Clients can already exist, but traffic is one rate shared by all |
| Components that fail at a set second | 9, later 7 | Small to medium: the steady-flow loop can set capacity to zero |
| Reads and writes told apart; a server uses several databases | 4, 6 | Medium: touches routing, connection rules and response time |
| Uneven key popularity; databases that hold a share of keys | 5 | Medium, after the change above |
| Retries fed back into later steps | 10 | Medium: feedback inside the engine, without loops in the design |
| Copying Jobs to several Worker groups | 14 | Small, after queues |
| Kinds of traffic with different paths (files, open connections) | 15, 16 | Medium to large |
| Regions and distance | 17 | Large for one Chapter; do it last |

## Not verified

- The full contents of *Designing Data-Intensive Applications*, 2nd edition. The publisher's page refused automated reading, so the book is not used as evidence for the order. The authors' [references repository](https://github.com/ept/ddia2-references) confirms 14 chapters but gives no titles.
- Several Hello Interview pages are partly paywalled: only their outlines and headings were read [5][6][9][17].
- Grokking the System Design Interview was not read.
- Very long pages [1][2] were read only up to the tool's first 100,000 characters; both tables of contents fall inside that part.
- The pages were read through a tool that summarises them, so fine wording was not checked against the originals.

## Sources

1. Donne Martin, [The System Design Primer](https://github.com/donnemartin/system-design-primer)
2. Karan Pratap Singh, [System Design course](https://github.com/karanpratapsingh/system-design)
3. Hello Interview, [System Design in a Hurry](https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction) and [Core Concepts](https://www.hellointerview.com/learn/system-design/in-a-hurry/core-concepts)
4. ByteByteGo (Alex Xu), [Scale from zero to millions of users](https://bytebytego.com/courses/system-design-interview/scale-from-zero-to-millions-of-users)
5. Hello Interview, [Scaling reads](https://www.hellointerview.com/learn/system-design/patterns/scaling-reads)
6. Hello Interview, [Scaling writes](https://www.hellointerview.com/learn/system-design/patterns/scaling-writes)
7. Microsoft, [Sharding pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/sharding)
8. MIT 6.5840 Distributed Systems, [schedule](https://pdos.csail.mit.edu/6.824/schedule.html)
9. Hello Interview, [Common patterns](https://www.hellointerview.com/learn/system-design/in-a-hurry/patterns)
10. Microsoft, [Cloud design patterns](https://learn.microsoft.com/en-us/azure/architecture/patterns/)
11. AWS, [Read replicas](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_ReadRepl.html)
12. Amazon Builders' Library, [Timeouts, retries and backoff with jitter](https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter)
13. Microsoft, [Circuit Breaker pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker)
14. Microsoft, [Publisher-Subscriber pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/publisher-subscriber)
15. Microsoft, [Rate Limiting pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/rate-limiting-pattern)
16. Google SRE Book, [Managing critical state](https://sre.google/sre-book/managing-critical-state/)
17. Hello Interview, [Real-time updates](https://www.hellointerview.com/learn/system-design/patterns/realtime-updates)
18. Microsoft, [Static Content Hosting pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/static-content-hosting)
19. Microsoft, [Geode pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/geodes) (summary read in [10])
20. Google SRE Book, [Addressing cascading failures](https://sre.google/sre-book/addressing-cascading-failures/) (already cited by the first two Lessons)
21. ByteByteGo, [Back-of-the-envelope estimation](https://bytebytego.com/courses/system-design-interview/back-of-the-envelope-estimation)
22. Google, [SRE Book contents](https://sre.google/sre-book/table-of-contents/)
