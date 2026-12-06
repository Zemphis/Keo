---
id: cache-basics
version: 1
---

# Cache basics

A cache keeps a copy of data somewhere faster or closer than its source, so most requests never reach the slow
source at all. Caches show up in almost every system design answer, and the interviewer will probe whether you know
**why** they work, **where** to put them and **what** they cost you.

## Why caches work

Caches rely on access patterns being uneven:

- **Temporal locality**: data used recently is likely to be used again soon (a trending post, the logged-in user's
  profile).
- **Spatial locality**: data near recently used data is likely to be used next (the next items in an array, the next
  page of results).
- **Skew**: in most real workloads a small fraction of keys gets most of the reads. If 20% of products receive 80% of
  page views, a cache holding that 20% absorbs most of the traffic.

If every key were equally likely and never repeated, a cache smaller than the data set would rarely help.

## Hit rate and average latency

A request that finds its data in the cache is a **hit**; one that must go to the source is a **miss**. The **hit
rate** is hits divided by total requests. Average latency is a weighted mix:

$$\text{avg} = h \cdot t_{\text{cache}} + (1 - h) \cdot t_{\text{source}}$$

(A miss usually costs the cache lookup plus the source; that small extra is often ignored.)

> [!example] Why a few percent matter
> Cache read: 1 ms. Database read: 50 ms.
>
> - Hit rate 90%: $0.9 \cdot 1 + 0.1 \cdot 50 = 5.9$ ms on average.
> - Hit rate 99%: $0.99 \cdot 1 + 0.01 \cdot 50 = 1.49$ ms.
>
> Going from 90% to 99% cuts average latency by about 4× and database load by 10× (10% of requests reach it versus
> 1%). Misses dominate the cost, so improving the hit rate matters more than speeding up the cache.

## Where caches sit

A single request can pass through several caches:

| Layer                   | Example                           | What it caches                            |
| ----------------------- | --------------------------------- | ----------------------------------------- |
| Client                  | browser cache, mobile app storage | static assets, API responses              |
| Edge                    | CDN                               | images, scripts, video, some HTML         |
| Reverse proxy           | Nginx, Varnish                    | whole HTTP responses                      |
| Application, in-process | a hash map in the server's memory | hot configuration, small lookups          |
| Distributed cache       | Redis, Memcached                  | sessions, query results, computed objects |
| Database                | buffer pool, query cache          | disk pages, results                       |
| Hardware                | CPU L1/L2/L3 caches               | memory lines                              |

**In-process** caches are the fastest (no network hop) but each server has its own copy, so they can disagree, and
they are lost on restart. A **distributed** cache is shared by all servers, costs a network round trip (often under a
millisecond inside a data centre), and can be scaled independently.

## What is worth caching

Good candidates:

- **read-heavy** data, read far more often than written;
- **expensive** to produce: a slow query, a join across services, a rendered page, a machine-learning score;
- **tolerant of slight staleness**: a follower count that is a few seconds old is fine.

Poor candidates:

- data written as often as it is read (constant invalidation, few hits);
- data that must be exactly current (an account balance during a transfer, stock available at checkout);
- data unique to each request (a one-off search) that will never be read again;
- very large objects that would push many small, hot ones out.

> [!warning] Caches add a second copy
> Every cache is a copy that can go stale, a component that can fail, and memory you pay for. In an interview, say
> what happens on a miss, how the copy is kept fresh enough, and what the system does if the cache is down.

> [!question]- The cache is 1 ms, the database 20 ms, and the hit rate is 95%. What is the average latency?
> $0.95 \cdot 1 + 0.05 \cdot 20 = 0.95 + 1 = 1.95$ ms.

## Key takeaways

- Caches work because of temporal locality, spatial locality and skewed access.
- Average latency = hit rate × cache time + miss rate × source time; misses dominate, so hit rate matters most.
- Caches exist at every layer: browser, CDN, proxy, in-process, distributed (Redis/Memcached), database, CPU.
- Cache data that is read-heavy, expensive to produce and tolerant of staleness.
- Every cache is a copy: explain freshness, misses and what happens when it fails.
