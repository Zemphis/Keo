---
id: design-web-crawler
version: 1
---

# Walkthrough: a web crawler

A crawler starts from some seed pages, downloads them, extracts their links, and keeps going, building a copy of a large part of
the web for a search index, an archive or analysis. The algorithm is just breadth-first search; the design challenge is doing it
across billions of pages while being **polite** to websites, **avoiding duplicates and traps**, and spreading the work over many
machines.

## 1. Requirements

Functional: given seed URLs, fetch pages, extract links, store page content for downstream processing, and recrawl pages to keep
them fresh. HTML only for this design.

Non-functional: scale (billions of pages); politeness (never overload a site; respect its crawl rules in `robots.txt`); robustness
(malformed pages, slow servers, traps); extensibility (new content types and processors later).

## 2. Estimates

Target 1 billion pages a month.

- 10^9 ÷ (2.5 × 10^6 s) = **400 pages/s**, about 1,000/s at peak.
- At 100 KB per page: 100 TB a month of raw content, stored compressed in object storage.
- At a few seconds per fetch (slow servers), hundreds to thousands of fetches must be **in flight** at once: fetchers are
  I/O-bound and run many concurrent connections.

## 3. The pipeline

1. **URL frontier**: the queue of URLs to crawl.
2. **Fetchers** take URLs, resolve DNS (with a **local DNS cache**, since lookups would otherwise be a bottleneck), check
   `robots.txt` (cached per host), and download.
3. **Content store**: raw pages go to object storage; a content-dedup check skips pages already seen.
4. **Parser / link extractor** finds links, normalises them, filters out unwanted ones.
5. **URL dedup**: links never seen before go back into the frontier.

Queues between the stages let each scale independently.

## 4. The URL frontier: priority and politeness

The frontier is more than a FIFO queue:

- **Priority**: important pages (high link popularity, frequently changing news sites) should be crawled first. Front queues hold
  URLs by priority level.
- **Politeness**: at most one connection at a time per host, with a delay between requests. Back queues are **one per host**, and
  a scheduler (a min-heap keyed by "next allowed fetch time" per host) hands a fetcher the next host that may be contacted.

So a URL flows: prioritiser → front queue by priority → back queue for its host → fetched when the host's turn comes.

## 5. Duplicate URLs and duplicate content

**URL normalisation** before dedup: lower-case the host, remove default ports and fragments (`#section`), resolve relative paths,
sort or drop tracking query parameters.

**Seen-URL test** across billions of URLs: an exact set would need a lot of memory. A **Bloom filter** answers "definitely not
seen" or "probably seen" in a few bits per URL. False positives mean a small fraction of new URLs are wrongly skipped, which is
acceptable for a crawler; false negatives can't happen.

**Duplicate content**: many URLs serve the same page (mirrors, session ids in URLs). Hash each page's content; skip if the hash is
known. Near-duplicates (same article with a different ad block) need similarity hashing (such as SimHash-style fingerprints).

## 6. Traps and cycles

- Infinite URL spaces: calendars with "next month" links forever, endlessly growing paths (`/a/a/a/a/...`), session ids in every
  link.
- Defences: maximum URL length and path depth, a per-host page budget, normalisation that strips session parameters, and
  noticing hosts that generate unusual numbers of unique URLs.
- Dedup itself prevents ordinary cycles (A links to B links to A).

## 7. Distributing the work

Partition the URL space **by host** (hash of the host name) across crawler machines. Each machine then owns its hosts' politeness
state and robots rules locally, and no two machines hit the same site at once. Links discovered for other hosts are sent to the
owning machine. Consistent hashing lets machines join or leave with little reshuffling.

## 8. Recrawling

Pages change at different rates. Track each page's observed change frequency (did the content hash change since last time?) and
schedule recrawls accordingly: news front pages every few minutes, rarely changing pages every few weeks. Conditional requests
(`If-Modified-Since`, ETags) avoid downloading unchanged pages.

> [!question]- Why does the frontier keep one back queue per host?
> So the scheduler can enforce politeness: at most one request in flight per host with a delay, while other hosts keep fetchers
> busy.

## Key takeaways

- Crawling is BFS at scale: frontier → fetch (with DNS and robots caches) → store → parse → dedup → frontier.
- The frontier combines priority (front queues) with per-host politeness (back queues plus a next-fetch-time heap).
- Normalise URLs; use a Bloom filter for seen URLs; hash content to detect duplicate pages.
- Defend against traps with depth, length and per-host limits.
- Partition by host across machines; schedule recrawls by observed change rate.
