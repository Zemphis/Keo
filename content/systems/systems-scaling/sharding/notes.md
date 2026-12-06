---
id: sharding
version: 1
---

# Sharding and consistent hashing

Replication copies the same data to more machines; it doesn't help when the data, or the write load, is too big for one
machine. **Sharding** (partitioning) splits the data so each machine holds only part of it. The design questions are how to
split, how to avoid hot spots, what happens to queries that need several shards, and how to move data when machines are added.

## Three ways to partition

| Strategy      | How                                                        | Strengths                                      | Weaknesses                                                       |
| ------------- | ---------------------------------------------------------- | ---------------------------------------------- | ---------------------------------------------------------------- |
| **Range**     | Each shard holds a range of keys (A–F, G–M, …; or by date) | Range scans stay on one shard                  | Hot spots when keys cluster (all of today's writes on one shard) |
| **Hash**      | `shard = hash(key) mod n`, or a hash ring                  | Spreads keys evenly                            | Range queries hit every shard; naive mod n reshuffles on resize  |
| **Directory** | A lookup service maps each key (or key range) to a shard   | Total flexibility; can move individual tenants | The directory is an extra hop and must be highly available       |

## Choosing a shard key

A good shard key:

- has **many distinct values** spread evenly (user id, not country);
- matches the **dominant query**, so most requests touch one shard (shard orders by `customer_id` if most queries are per
  customer);
- doesn't funnel new writes to one place (a timestamp or auto-increment id as a range key sends every insert to the last shard).

## Hot spots and skew

Even with a good key, one key can be enormous: a celebrity's account, a viral product. Mitigations:

- split the hot key by appending a small random suffix (`postId#0` to `postId#9`), spreading writes over 10 shards and reading all
  10 to combine;
- cache hot reads in front of the shards;
- give big tenants their own shard (easy with a directory).

## Cross-shard queries and joins

Anything that doesn't include the shard key must ask **every** shard and merge the results (scatter-gather), which is slow and
gets slower as shards are added. Options:

- **denormalize** so a query's data lives together on one shard;
- maintain a **secondary index** partitioned by the other key (a second table keyed by email that points to user id);
- move analytical queries to a separate system (a data warehouse) fed from the shards.

Transactions across shards need distributed coordination (such as two-phase commit), which is slow and fragile; designs usually
avoid them by keeping each transaction inside one shard.

## Rebalancing and consistent hashing

With `hash(key) mod n`, going from 4 to 5 shards changes the result for about 80% of keys: almost everything moves.

**Consistent hashing** places both shards and keys on a ring of hash values (say 0 to $2^{32} - 1$). Each key belongs to the first
shard clockwise from its position. Adding a shard takes over only the keys between it and its predecessor: about $1/n$ of the
data moves, all of it to the new shard. Removing a shard hands its keys to the next one.

**Virtual nodes** fix uneven ranges: each physical machine appears at many points on the ring (say 100 to 200), so its share
averages out, and a bigger machine can take more points. When a machine leaves, its load spreads over many others instead of one
neighbour.

An alternative many databases use: create many more partitions than machines up front (say 1,000) and move **whole partitions**
between machines; the key-to-partition mapping never changes.

> [!question]- Orders are sharded by order_id, but most queries ask for "all orders of customer X". What's wrong, and what would you change?
> Every customer query hits all shards. Shard by customer_id instead, so a customer's orders live together on one shard.

## Key takeaways

- Sharding splits data across machines for size and write throughput; replication copies it for availability.
- Range sharding keeps ranges together but can hot-spot; hash sharding spreads evenly but scatters ranges; directories add flexibility.
- Pick a high-cardinality shard key that matches the dominant query.
- Cross-shard queries scatter and gather; avoid them with denormalization, secondary indexes or a warehouse.
- Consistent hashing with virtual nodes moves about 1/n of keys when a node is added.
