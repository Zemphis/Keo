---
id: design-key-value-store
version: 1
---

# Walkthrough: a distributed key-value store

"Design a key-value store" asks you to put the building blocks together: partitioning, replication, consistency, failure handling
and a storage engine. The API is tiny (`get`, `put`, `delete`); the depth is in how the pieces interact. This walkthrough builds a
leaderless, highly available design, the shape many large key-value stores use.

## 1. Requirements

Functional: `put(key, value)`, `get(key)`, `delete(key)`; values up to about 1 MB.

Non-functional: scale to many terabytes and hundreds of thousands of operations per second; high availability (writes accepted even
when some nodes are down); tunable consistency; low latency.

## 2. Partitioning: consistent hashing

Place nodes on a hash ring with many **virtual nodes** each. A key belongs to the first node clockwise from its hash. Adding or
removing a machine moves only about $1/n$ of the keys, and virtual nodes spread that work over many machines. Any node can accept a
request and route it (or clients can be partition-aware).

## 3. Replication

Each key is stored on **N** nodes: the owner and the next N − 1 distinct physical nodes clockwise (its **preference list**), ideally
in different racks or zones. N = 3 is common.

## 4. Quorums and tunable consistency

A coordinator sends each write to all N replicas and waits for **W** acknowledgements; a read asks the replicas and waits for **R**
responses.

| Setting (N = 3) | Behaviour                                                          |
| --------------- | ------------------------------------------------------------------ |
| W = 3, R = 1    | Fast reads, writes fail if any replica is down                     |
| W = 1, R = 3    | Fast writes, slow reads                                            |
| W = 2, R = 2    | R + W > N: reads overlap the latest write; tolerates one node down |
| W = 1, R = 1    | Fastest and most available, eventual consistency only              |

With R + W > N, at least one replica read has the latest acknowledged write. Per-request settings let each use case choose.

## 5. Handling failures

- **Failure detection**: nodes exchange heartbeats through a **gossip** protocol; each node learns cluster membership and which
  nodes seem down, with no central coordinator.
- **Sloppy quorum and hinted handoff**: if a replica in the preference list is down, the write goes to the next healthy node
  along the ring with a **hint** ("this belongs to node C"). When C recovers, the hint is handed back. Writes stay available
  during temporary failures.
- **Anti-entropy**: replicas can still drift (missed hints, long outages). Each node builds a **Merkle tree** over its key ranges:
  leaves hash groups of keys, parents hash their children. Two replicas compare root hashes; if they differ, they descend only into
  the differing branches, finding inconsistent keys while exchanging very little data.
- **Read repair**: when a read sees replicas disagree, the coordinator writes the newest version back to stale replicas.

## 6. Conflict resolution

With no single leader, two clients can write the same key concurrently on different replicas.

- **Last-write-wins**: attach a timestamp; keep the latest. Simple, but clocks drift and concurrent writes are silently lost.
- **Version vectors** (vector clocks): each version carries a counter per replica that has updated it. Comparing vectors tells
  whether one version descends from another (keep the newer) or they're **concurrent** (keep both as siblings and let the client
  or an application rule merge them, like unioning shopping cart items).

## 7. The storage engine (one paragraph)

Each node uses a **log-structured** engine: a write is appended to a **write-ahead log** on disk (for durability) and inserted into
an in-memory sorted table, the **memtable**. When the memtable fills, it's written to disk as an immutable sorted file, an
**SSTable**. Reads check the memtable, then SSTables from newest to oldest, using a per-file **Bloom filter** to skip files that
can't contain the key. Background **compaction** merges SSTables, discarding overwritten values and deletion markers
(**tombstones**). Writes are sequential and fast; reads are helped by caching and Bloom filters.

## Summary of the design

| Concern                          | Technique                                    |
| -------------------------------- | -------------------------------------------- |
| Partitioning                     | Consistent hashing with virtual nodes        |
| Replication                      | N replicas along the ring, across zones      |
| Consistency                      | Tunable quorums (R + W > N for strong reads) |
| Temporary failures               | Sloppy quorum + hinted handoff               |
| Permanent drift                  | Merkle-tree anti-entropy, read repair        |
| Membership and failure detection | Gossip                                       |
| Conflicts                        | Version vectors (or last-write-wins)         |
| Storage                          | WAL + memtable + SSTables + compaction       |

> [!question]- How do two replicas find which keys differ without sending all their keys to each other?
> They compare Merkle tree hashes top-down and only descend into subtrees whose hashes differ.

## Key takeaways

- Consistent hashing partitions keys; N replicas follow each key along the ring.
- Quorums (R, W) tune consistency against latency and availability; R + W > N gives overlapping reads.
- Gossip detects failures; hinted handoff keeps writes available; Merkle trees and read repair fix drift.
- Concurrent writes are resolved by last-write-wins or detected with version vectors.
- Storage: write-ahead log, memtable, SSTables with Bloom filters, compaction.
