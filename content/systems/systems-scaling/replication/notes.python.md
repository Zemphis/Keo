---
id: replication
version: 1
---

# Replication

Replication keeps copies of the same data on several machines. It buys **availability** (if one machine dies, another has the
data), **read scaling** (spread reads across copies) and **locality** (a copy near each region's users). The hard part is keeping
the copies in step, and deciding what happens when they're not.

## Leader-follower replication

The most common setup:

- one **leader** (primary) accepts all writes;
- the leader streams its changes (its log) to **followers** (replicas), which apply them in the same order;
- reads can go to the leader or to followers.

Simple and predictable: there's one order of writes, so there are no write conflicts. The leader is the bottleneck for writes and
must be replaced if it fails.

## Synchronous vs asynchronous replication

|                               | Synchronous                                      | Asynchronous                                          |
| ----------------------------- | ------------------------------------------------ | ----------------------------------------------------- |
| Leader acknowledges a write   | After followers confirm they have it             | Immediately, followers catch up later                 |
| Write latency                 | Higher (waits for the slowest required follower) | Low                                                   |
| If the leader dies            | Committed writes are on a follower; nothing lost | Recent writes not yet copied are **lost** on failover |
| If a follower is slow or down | Writes stall                                     | Writes continue                                       |

A common compromise is **semi-synchronous**: wait for **one** follower, the rest asynchronous.

## Failover

When the leader fails, a follower is promoted:

1. detect the failure (timeouts, which can be wrong: a slow leader isn't a dead one);
2. choose the most up-to-date follower;
3. point writes at it (update the config, DNS or proxy).

Risks: with asynchronous replication, the new leader may lack the old leader's last writes. **Split brain**: if the old leader comes
back still thinking it's in charge, two leaders accept writes. Systems guard against this with fencing (the old leader is cut off)
and with consensus-based election.

## Replication lag and its anomalies

Asynchronous followers are behind by milliseconds to (under load) seconds or more. Reading from them causes:

- **Reading your own writes fails**: a user edits their profile, reloads, and the follower shows the old version. Fix: read
  your own recent writes from the leader (for example, for a minute after writing), or track the write's log position and wait until
  the follower has reached it.
- **Going back in time**: two reads hit two followers with different lag, and newer data appears then disappears. Fix: pin each
  user to one follower (**monotonic reads**).
- **Causality violations**: a reply appears before the message it answers. Fix: keep related writes on the same partition or track
  dependencies.

## Multi-leader and leaderless replication

- **Multi-leader**: several leaders (often one per region) accept writes and replicate to each other. Writes are local and fast,
  and a region can keep working when disconnected, but **conflicting** concurrent writes to the same item must be resolved (last
  write wins, merging, or asking the user).
- **Leaderless**: clients write to several replicas directly and read from several. With `N` replicas, a write waits for `W`
  acknowledgements and a read queries `R` replicas. If **R + W > N**, every read set overlaps every write set, so at least one
  replica in the read has the latest write (use versions to tell which). For example N = 3, W = 2, R = 2.

> [!question]- With asynchronous replication, the leader acknowledges a write and crashes a millisecond later. What can happen?
> The write may not have reached any follower, so after failover it's lost even though the client was told it succeeded.

## Key takeaways

- Replication gives availability, read scaling and locality.
- Leader-follower: one writer, followers replay its log in order.
- Synchronous replication loses nothing on failover but slows writes; asynchronous is fast but can lose recent writes.
- Replication lag breaks read-your-writes and monotonic reads; route recent readers to the leader or pin users to replicas.
- Multi-leader needs conflict resolution; leaderless quorums need R + W > N for reads to see the latest write.
