---
id: design-interview-framework
version: 1
---

# How to run a system design interview

A system design interview is a 45-minute conversation about an open-ended problem ("design a ride-sharing service"). There's no
single right answer; the interviewer is judging how you **structure** an ambiguous problem, make and justify **trade-offs**, and
go **deep** where it matters. A repeatable framework keeps you from rambling or stalling.

## The framework, with a time budget

| Step                       | Time       | Output                                                       |
| -------------------------- | ---------- | ------------------------------------------------------------ |
| 1. Clarify requirements    | 5 min      | Functional list, non-functional targets, what's out of scope |
| 2. Estimate                | 3 to 5 min | Requests per second, storage, read/write ratio               |
| 3. API and data model      | 5 min      | Main endpoints, core tables or entities                      |
| 4. High-level design       | 10 min     | Boxes and arrows for the main flows                          |
| 5. Deep dives              | 15 min     | The hardest one or two parts in detail                       |
| 6. Bottlenecks and wrap-up | 5 min      | Failure points, scaling limits, what you'd do next           |

## 1. Clarify requirements

**Functional**: what must the system do? List 3 to 5 core features and confirm them. "Users post photos, follow others, and see a
feed of followed users' photos. Comments and stories are out of scope."

**Non-functional**: how well must it do it?

- scale (users, requests, data size);
- latency targets (feed loads in under 200 ms);
- availability vs consistency (is a slightly stale feed acceptable?);
- durability (can we ever lose a photo? no);
- read-heavy or write-heavy.

Ask, but don't interrogate: propose reasonable assumptions and let the interviewer correct them.

## 2. Estimate

Only what changes the design: requests per second at peak, storage growth, bandwidth for media. Say what the numbers imply ("about
100,000 reads per second, so the read path needs caching and replicas").

## 3. API and data model

Sketch the main endpoints (`POST /photos`, `GET /feed?cursor=`) and the core entities with keys. This fixes vocabulary for the rest
of the interview and surfaces the access patterns that decide storage choices.

## 4. High-level design

Draw the main path end to end: clients → load balancer → services → caches → databases, object storage, queues. Walk one write and
one read through it. Keep it simple first; a working simple design beats an elaborate unfinished one.

## 5. Deep dives

Pick, or let the interviewer pick, the parts that are hard for **this** problem: feed generation for a social app, matching for
ride-sharing, ordering for chat. Discuss alternatives, their trade-offs, and choose. This is where most of the signal is.

## 6. Bottlenecks and wrap-up

Walk the diagram asking "what breaks at 10× load?" and "what if this box dies?". Mention monitoring, and what you'd build next.

## Habits that score well

- **Make assumptions explicit** and write them down.
- **Drive**: announce what you're about to do ("next, let me sketch the data model"), and check in ("should I go deeper on storage
  or on the feed?").
- **Trade-offs over buzzwords**: "a queue here decouples upload from thumbnail generation, at the cost of thumbnails appearing a few
  seconds late" beats "add Kafka".
- **Numbers** where they matter.
- **Stay concrete**: name the data, the key, the query.

## What interviewers look for at different levels

- **Early career**: a sound, working design; knowledge of the building blocks; clear communication.
- **Mid-level**: sensible trade-offs, handling scale and failure, depth in at least one area.
- **Senior**: driving the whole conversation, spotting the real hard problem early, operational concerns (deployment, monitoring,
  cost), and knowing when **not** to add complexity.

> [!question]- Ten minutes in, you are still listing requirements. What should you do?
> Summarise the requirements you have, state assumptions for the rest, and move on to estimation and the high-level design.

## Key takeaways

- Clarify (functional and non-functional), estimate, sketch API and data model, draw the high-level design, deep-dive, wrap up.
- Budget time; a complete simple design beats an unfinished elaborate one.
- State assumptions, drive the conversation and check in.
- Justify every component by the trade-off it makes; use numbers where they change decisions.
- Depth on the problem's hardest part is where most of the signal comes from.
