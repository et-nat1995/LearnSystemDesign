# Learn System Design

An interactive course that takes a working developer from never having designed a large system to designing one and defending its trade-offs.

## Language

**Learner**:
A working developer taking the course, who has built apps with an API and a database but never designed a large system.
_Avoid_: User, student, player

**Chapter**:
A self-contained unit of the course covering one system design topic: a Warm-up, reading and video, a Challenge, then a Defence.
_Avoid_: Module, unit, course

**Step**:
One of the four parts of a Chapter, taken in order. It is finished when the Learner moves on from it, beaten or not.
_Avoid_: Stage, lesson, page

**Lesson**:
The illustrated reading in a Chapter that explains why the Warm-up failed and what to do about it.
_Avoid_: Article, theory

**Simulator**:
The interactive space where a Learner places Components, sends traffic through them and watches how the system behaves.
_Avoid_: Sandbox, playground, diagram editor

**Component**:
A building block placed in the Simulator, such as a server, load balancer, cache, queue or database.
_Avoid_: Node, block, widget

**Challenge**:
A problem the Learner beats in the Simulator by meeting every Target within a Budget.
_Avoid_: Exercise, level, puzzle

**Warm-up**:
A small Simulator problem that opens a Chapter and is meant to fail, giving the reading and video a purpose.
_Avoid_: Intro, tutorial, demo

**Target**:
A measurable condition a design must meet to beat a Challenge, such as response time or error rate under a given load.
_Avoid_: Objective, requirement, SLO

**Budget**:
The maximum total cost of Components allowed in a Challenge.
_Avoid_: Credits, coins, money

**Star**:
A mark of design quality, one to three per beaten Challenge, earned by better designs rather than time spent.
_Avoid_: Point, XP, badge

**Course Map**:
The visual overview of all Chapters that fills in as the Learner progresses.
_Avoid_: Dashboard, skill tree, menu

**Defence**:
The Learner's written justification of their design's trade-offs, self-marked against a model answer and checklist.
_Avoid_: Essay, reflection, quiz

**Time to live**:
How long a cache may keep an answer before it has to be fetched from the database again.
_Avoid_: Expiry, TTL (except where a Lesson introduces the abbreviation), max age

**Stale**:
Said of an answer from a cache that may no longer match the database. The longer the Time to live, the staler an answer can be.
_Avoid_: Old, outdated, dirty

**Hit rate**:
The share of requests that a cache answers itself, without the database.
_Avoid_: Hit ratio, cache efficiency

**Job**:
Work that a request sets off and that can be finished after the request is answered, such as making a ticket.
_Avoid_: Task, message, event

**Queue**:
A Component that holds Jobs until a Worker is free to do them, so a server can answer without waiting for the work.
_Avoid_: Broker, buffer, waiting line

**Worker**:
A Component that does Jobs, either handed to it directly by a server that waits for it, or taken from a Queue.
_Avoid_: Consumer, processor, background server

**Waiting line**:
The requests or Jobs held up at any Component that is short of capacity. Every Component has a short one of its own, and new arrivals are dropped when it is full.
_Avoid_: Queue, backlog
