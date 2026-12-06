---
id: caching-strategies
version: 1
---

# Caching strategies and invalidation

Adding a cache is easy; keeping it in step with the database is the hard part. This lesson covers the standard ways
reads and writes flow through a cache, how stale data is removed, and the failure modes interviewers like to ask
about.

## Read strategies

**Cache-aside (lazy loading).** The application talks to both the cache and the database.

1. Read from the cache.
2. On a miss, read from the database, write the result into the cache, return it.

It is the most common pattern. Only data that is actually requested gets cached, and if the cache goes down the
application still works (slowly) from the database. The cost: the first request for each key is a miss, and the
application code owns the caching logic.

**Read-through.** The application only talks to the cache; on a miss, the **cache itself** loads from the database.
Same behaviour as cache-aside, but the loading logic lives in the cache layer (a library or a caching proxy), which
keeps application code simpler.

## Write strategies

| Strategy                  | On write                                                                 | Strengths                                         | Weaknesses                                                          |
| ------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------- | ------------------------------------------------------------------- |
| Write-through             | write to cache **and** database, synchronously                           | cache always fresh for written keys; no data loss | every write pays both latencies; caches data that may never be read |
| Write-back (write-behind) | write to cache only; flush to the database later, in batches             | very fast writes; absorbs bursts                  | data lost if the cache fails before flushing; database lags behind  |
| Write-around              | write to the database only; the cache entry is removed or left to expire | cache isn't filled with write-once data           | a read right after a write is a miss                                |

Choosing:

- Read-mostly data that must be fresh after updates: **cache-aside + delete on write**, or write-through.
- Write-heavy data where losing a few seconds is acceptable (view counters, metrics): **write-back**.
- Data written once and rarely read back (logs, uploads): **write-around**.

## Invalidation

> [!note] The hard part
> Every cached value is a copy that may go stale. Invalidation is how you bound that staleness.

**TTL (time to live).** Each entry expires after a fixed time. Simple and self-healing: even if every other mechanism
fails, staleness is bounded by the TTL. Shorter TTLs mean fresher data but more misses.

**Delete on write.** When the data changes, delete the cache entry; the next read reloads it. Deleting is safer than
updating the cache with the new value, because two concurrent writers can update the cache in the opposite order
from the database and leave the wrong value behind for good.

> [!warning] Order matters
> "Update the cache, then the database" is unsafe: if the database write fails, the cache holds a value that never
> existed. The usual order is **update the database, then delete the cache entry**. A small race remains (a reader
> loads the old value just before the delete and writes it back just after), which is why a TTL is kept as a safety
> net.

**Versioned keys.** Put a version in the key (`user:42:v7`). Changing the data bumps the version, so readers simply
stop asking for the old key, which ages out. This is the same idea as cache-busting file names for static assets.

## Failure modes

**Cache stampede (thundering herd).** A popular key expires, and thousands of requests miss at the same moment and
all hit the database. Fixes:

- **request coalescing / locking**: only one request recomputes the value; the others wait for it or briefly serve
  the stale value;
- **jittered TTLs**: add randomness so many keys don't expire together;
- **early refresh**: refresh hot keys in the background shortly before they expire.

**Hot keys.** One key gets so much traffic that the single cache node holding it is overloaded. Replicate the key
across several nodes, or keep a small in-process copy on each application server.

**Cold start.** After a restart or a new deployment the cache is empty and every request misses. Warm the cache with
the most popular keys first, or bring traffic back gradually.

**Caching negative results.** If nonexistent keys are never cached, repeated lookups for them (or an attacker sending
random ids) always reach the database. Cache "not found" too, with a short TTL.

> [!question]- Why delete the cache entry on write instead of writing the new value into it?
> Concurrent writers can update the cache in a different order from the database, leaving a stale value with no
> expiry in sight. Deleting means the next read loads whatever the database holds.

## Key takeaways

- Cache-aside: the application reads the cache, loads from the database on a miss, then fills the cache.
- Write-through is fresh but slower; write-back is fast but can lose data; write-around avoids caching write-once data.
- Update the database, then delete the cache entry; keep a TTL as a safety net for races.
- Prevent stampedes with locking/coalescing, jittered TTLs and early refresh.
- Watch for hot keys, cold starts and repeated misses on nonexistent keys.
