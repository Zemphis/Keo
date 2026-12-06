---
id: design-url-shortener
version: 1
---

# Walkthrough: a link shortener

A link shortener turns a long URL into a short one (`sho.rt/k3Xa9Qz`) that redirects to the original. It's small enough to cover
end to end in an interview, yet it touches key generation, caching, storage and sharding. Here it is, step by step through the
framework.

## 1. Requirements

Functional:

- create a short link for a long URL (optionally with a custom alias and an expiry);
- visiting the short link redirects to the long URL;
- basic click counts for the link's owner.

Non-functional:

- redirects are **fast** (tens of milliseconds) and **highly available**: a broken redirect breaks every page that embeds it;
- short codes are unique and hard to guess one from another;
- heavily **read-dominated**.

## 2. Estimates

Assume 50 million new links a month and 100 redirects per link on average over its life.

- Writes: 5 × 10^7 ÷ (2.5 × 10^6 s) = **20 links/s**.
- Reads: 100 × 20 = **2,000 redirects/s** on average; plan for 10,000/s at peak.
- Storage: each record about 500 bytes; 5 × 10^7 × 12 months × 5 years = 3 × 10^9 links × 500 B = **1.5 TB**.

Conclusion: modest writes, a heavy and latency-sensitive read path, data that fits a small cluster.

## 3. API and data model

```text
POST /links        { "url": "...", "alias": "optional", "expiresAt": "optional" }  ->  { "short": "k3Xa9Qz" }
GET  /{code}       ->  301 or 302 redirect to the long URL
GET  /links/{code}/stats  ->  click counts (owner only)
```

`links(code PK, long_url, owner_id, created_at, expires_at)`; click counts kept separately.

## 4. Generating short codes

With 62 characters (a–z, A–Z, 0–9), 7 characters give $62^7 \approx 3.5 \times 10^{12}$ codes, plenty for billions of links.

| Approach           | How                                                                                      | Pros                                         | Cons                                                                            |
| ------------------ | ---------------------------------------------------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------- |
| Hash the URL       | First 7 characters of a hash of the URL (base-62)                                        | Same URL gets the same code; no coordination | **Collisions**: check and retry with a salt; one code per URL may not be wanted |
| Counter + base-62  | A global counter; encode each new id in base 62                                          | No collisions, compact                       | The counter is a bottleneck/SPOF; codes are sequential and guessable            |
| Counter ranges     | Each server reserves a block of 10,000 ids from a coordinator and hands them out locally | No collisions, no per-request coordination   | Still guessable unless the ids are shuffled (e.g. a reversible bit permutation) |
| Pre-generated keys | A key service generates random unused codes in advance; servers take batches             | Fast, unguessable, no collisions             | Extra service and storage; track used keys                                      |

A good interview answer: **counter ranges** for uniqueness without coordination per request, with the ids passed through a
reversible scrambling function so codes don't reveal the sequence; or **random codes** with a uniqueness check (a conditional insert
fails on collision and the server retries). Custom aliases are inserted with the same uniqueness check.

## 5. The redirect path

1. `GET /k3Xa9Qz` arrives at a load balancer and an app server.
2. Look up the code in a **cache** (Redis); on a miss, read the database and fill the cache.
3. Respond with a redirect.

**301 vs 302**: a 301 (permanent) lets browsers cache the redirect, cutting load, but later clicks never reach the service, so
they can't be counted and the target can't be changed. A **302** (temporary) sends every click through the service: needed for
analytics and editable links. Most shorteners with analytics use 302.

**Analytics**: don't update a counter in the database on every redirect; publish a click event to a **queue**, and aggregate in
batches. The redirect stays fast even if analytics fall behind.

## 6. Caching, storage and sharding

- Access is skewed: a small fraction of links gets most clicks. A cache holding the hot links absorbs most reads; cache expiry
  respects link expiry.
- The data is a simple key-value lookup by code: a key-value or wide-column store fits well, or a relational database sharded by
  code (hash of the code spreads load evenly; redirects only ever look up by code).
- Replicate across zones for availability; redirects can be served from replicas.

## 7. Abuse prevention

- Rate-limit link creation per user and per IP.
- Check long URLs against malware and phishing lists when created (and periodically after), and show an interstitial warning or
  disable flagged links.
- Unguessable codes stop people from enumerating others' private links.

## Bottlenecks and failures

- Cache down: the database must survive the read load (replicas), or traffic is shed gracefully.
- Key generation down: servers holding unused id blocks keep working for a while.
- A viral link: the cache (and a CDN for redirects, if analytics allow) handles it.

> [!question]- Why does a shortener with click analytics usually answer with 302 rather than 301?
> Browsers cache 301 redirects and skip the service on later clicks, so those clicks couldn't be counted or the destination
> changed.

## Key takeaways

- Read-heavy: about 100 reads per write; the redirect path must be fast and highly available.
- 7 base-62 characters give about 3.5 trillion codes; generate them with counter ranges (scrambled), random codes plus a uniqueness
  check, or a pre-generated key service.
- Cache hot codes; shard by code; replicate for availability.
- 302 keeps analytics and editable links possible; record clicks asynchronously through a queue.
- Rate-limit creation, scan targets for abuse, keep codes unguessable.
