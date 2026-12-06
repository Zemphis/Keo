---
id: design-typeahead
version: 1
---

# Walkthrough: search autocomplete

As a user types into a search box, the system suggests the most popular queries that start with what they've typed so far.
Suggestions must appear within a keystroke's time, roughly 100 ms end to end, for a huge number of users. The key insight is to
**precompute** answers for prefixes rather than search at request time.

## 1. Requirements

Functional: for a prefix, return the top 5 to 10 completions ranked by popularity; suggestions reflect recent trends within hours;
inappropriate suggestions can be removed.

Non-functional: very low latency; very high read volume; suggestions may be slightly stale.

## 2. Estimates

Assume 50 million daily searches, about 20 characters each, one suggestion request per keystroke:

- 5 × 10^7 × 20 = 10^9 suggestion requests a day ÷ 10^5 = **10,000/s**, peaking well above.
- With client-side debouncing (below), maybe a third of that.
- The set of distinct popular queries worth suggesting: tens to hundreds of millions, small enough to hold in memory across a few
  machines when compressed.

## 3. Data structure: a trie with top-k at each node

A **trie** maps each prefix to a node. Finding the node for prefix `p` takes $O(|p|)$ steps. But collecting the best completions by
exploring the whole subtree below it would be far too slow for short prefixes like `"a"`.

So each node **stores its top-k completions** (say k = 10), precomputed:

```text
"ca"  -> [cat videos, car insurance, cake recipe, ...]
"cak" -> [cake recipe, cake pops, cakewalk, ...]
```

A request is now: walk to the node (or look the prefix up directly in a hash map of prefix → list), return its list. $O(|p|)$,
independent of how many queries exist. The cost is memory (k entries per node) and work at build time.

## 4. Building and updating

Real-time updates to every ancestor's top-k list on each search would be very write-heavy. Instead:

1. **Log** every search query (asynchronously).
2. A periodic **batch job** (hourly or daily) aggregates counts per query over a time window, weighting recent searches more.
3. It builds a new trie (or prefix table) with top-k lists, filtered against a blocklist.
4. Serving machines **swap** to the new version atomically.

For fast-moving trends, a smaller streaming job can count the last few minutes and merge a "trending" list into results.

## 5. Serving and sharding

- The structure is read-only between rebuilds, so it replicates easily: many identical serving replicas behind a load balancer.
- If it's too large for one machine, **shard by prefix**: for example by the first one or two characters. Prefix popularity is
  uneven (far more queries start with "s" than "x"), so assign ranges by measured load, not alphabetically evenly.

## 6. Caching

- **Edge/CDN and browser caching**: suggestion responses for short, popular prefixes are identical for all users. Cache them with a
  short TTL; most requests never reach the servers.
- Personalised suggestions (from the user's own history) are merged on the client or in a separate small call.

## 7. Client-side behaviour

- **Debounce**: wait until typing pauses for about 50 to 150 ms before sending a request, cutting requests sharply.
- **Cancel or ignore stale responses**: a slow response for "ca" mustn't overwrite the newer results for "cak".
- **Reuse**: results for "cak" can be filtered locally from results for "ca" when the list is long enough.

## Latency budget

Network round trip (often the largest part; CDN caching helps most), plus a sub-millisecond in-memory lookup, plus rendering.
Keeping the server work trivial is the point of precomputation.

> [!question]- Why store the top-k completions at every trie node instead of searching the subtree on each request?
> Short prefixes have enormous subtrees; precomputing makes every lookup O(prefix length), trading memory and build time for
> latency.

## Key takeaways

- A trie (or prefix table) with precomputed top-k completions per node answers in O(prefix length).
- Build offline from query logs on a schedule, weighting recent searches; swap versions atomically; add a streaming trending list.
- Serve from read-only replicas; shard by prefix ranges balanced by load.
- Cache popular prefixes at the edge and in the browser.
- Debounce on the client and drop stale responses.
