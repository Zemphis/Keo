---
id: consistency-and-cap
version: 1
---

# Consistency and the CAP theorem

Once data lives on several machines, "what does a read return?" stops having an obvious answer. Interviewers want you to
choose a consistency level **per feature**, justify it, and state the CAP theorem correctly (it's often misquoted).

## Strong vs eventual consistency

- **Strong consistency** (linearizability): the system behaves as if there were one copy. Once a write completes, every later
  read, from anyone, anywhere, sees it.
- **Eventual consistency**: if writes stop, all replicas eventually converge, but meanwhile reads may return stale values, and
  different users may see different values.

Concrete examples:

| Feature                                 | Stale read means                    | Choice                 |
| --------------------------------------- | ----------------------------------- | ---------------------- |
| Bank balance before a withdrawal        | Spending money twice                | Strong                 |
| Seat reservation, inventory at checkout | Double booking, overselling         | Strong (for that step) |
| Usernames must be unique                | Two users get the same name         | Strong                 |
| Like count on a post                    | 1,203 instead of 1,205 for a moment | Eventual               |
| Follower's view of a new post           | Appears a few seconds late          | Eventual               |
| Product description                     | An old description briefly          | Eventual               |

In between are useful guarantees: **read-your-writes** (you always see your own changes), **monotonic reads** (you never see
time go backwards), **causal consistency** (a reply never appears before the message it answers).

## The CAP theorem, stated correctly

In a distributed data store, a **network partition** (some nodes can't talk to others) will happen sooner or later. **During a
partition**, the system must choose:

- **Consistency**: refuse (or delay) requests that can't be answered consistently, losing availability for some clients; or
- **Availability**: answer every request from whatever replica is reachable, accepting that answers may be stale or that
  conflicting writes must be merged later.

You can't have both **during** a partition. "Pick two of three" is misleading: partition tolerance isn't optional for a system
across machines, and when there's **no** partition you can have both consistency and availability.

- **CP** examples: a system that elects a leader by majority; the minority side stops accepting writes.
- **AP** examples: a shopping cart or like counter that accepts writes on both sides and merges them afterwards.

## PACELC: the other half

CAP only talks about partitions. **PACELC** adds: **if** Partition, choose Availability or Consistency; **Else** (normal
operation), choose **Latency** or **Consistency**. Strong consistency needs coordination (waiting for a quorum or a leader, possibly
across regions), which adds latency on every request, even when nothing is broken. That everyday cost is often what drives the
choice.

## Choosing per feature

A single product mixes levels: strong for payments, inventory reservations and unique constraints; eventual for counters, feeds,
recommendations and search results. Say which data needs which, and why, in terms of what a stale read would cost the user or the
business.

## Idempotency and retries

Distributed systems fail **partially**: a request can time out after the server did the work. Clients retry, so the same
operation may arrive twice. Make operations **idempotent**:

- natural idempotency: "set status to shipped" can be repeated safely; "add 1" can't;
- **idempotency keys**: the client sends a unique id with the request; the server stores the outcome for that id and returns it for
  repeats;
- deduplicate messages by id in consumers.

Combined with retries (with exponential back-off and jitter), idempotency turns "at least once" delivery into effectively once.

> [!question]- During a partition, the minority side of a database cluster rejects writes. Is it choosing C or A?
> Consistency: it gives up availability on that side to avoid accepting writes that could conflict.

## Key takeaways

- Strong consistency: reads see the latest completed write. Eventual: replicas converge, reads may be stale meanwhile.
- CAP: during a network partition, choose consistency or availability; with no partition you can have both.
- PACELC: without partitions, the trade-off is latency vs consistency.
- Choose per feature by the cost of a stale read: strong for money and uniqueness, eventual for counts and feeds.
- Partial failures cause retries; idempotent operations and idempotency keys make them safe.
