---
id: estimation
version: 1
---

# Back-of-the-envelope estimation

Early in a design interview you estimate load and storage. The goal isn't precision; it's knowing whether you're designing for
one machine or a thousand, and which resource (requests, storage, bandwidth) will hurt first. Round aggressively, state
assumptions out loud, and keep the units straight.

## Numbers to carry

| Quantity                                        | Handy value                                   |
| ----------------------------------------------- | --------------------------------------------- |
| Seconds in a day                                | 86,400, call it **10^5**                      |
| Seconds in a month                              | about 2.5 × 10^6                              |
| Seconds in a year                               | about 3 × 10^7                                |
| 2^10, 2^20, 2^30, 2^40                          | about 10^3 (K), 10^6 (M), 10^9 (G), 10^12 (T) |
| A short text record (id, timestamps, 200 chars) | about 1 KB with overhead                      |
| A compressed photo                              | about 200 KB to 2 MB                          |
| A minute of compressed HD video                 | tens of MB                                    |

Latency numbers:

| Operation                          | Time                  |
| ---------------------------------- | --------------------- |
| Main memory reference              | about 100 ns          |
| Read 1 MB sequentially from memory | about 10 µs to 100 µs |
| SSD random read                    | about 100 µs          |
| Read 1 MB sequentially from SSD    | about 1 ms            |
| Round trip within a data centre    | about 0.5 ms          |
| Round trip between continents      | about 100 to 150 ms   |

## Requests per second

Daily active users × actions per user per day ÷ 10^5 seconds.

Then **peak**: traffic isn't flat. Multiply the average by 2 to 10 depending on the product (evening peaks, launches, events).

## Storage

Items created per day × size per item × retention. Then add replication (usually ×3) and indexes or overhead.

## Bandwidth

Requests per second × response size, for reads and writes separately. Reads often dominate for media.

## A worked example: a recipe-sharing app

Assumptions (state them): 20 million daily active users; each views 10 recipes and 1 in 20 users posts one recipe per day; a
recipe is 2 KB of text plus one 500 KB photo; keep everything 5 years.

- **Reads**: 20 M × 10 = 2 × 10^8 views a day ÷ 10^5 s = **2,000 views/s** on average; at a 5× peak, **10,000/s**.
- **Writes**: 20 M ÷ 20 = 10^6 recipes a day ÷ 10^5 s = **10 posts/s**. Read-to-write ratio is 200 : 1, so caching matters far
  more than write throughput.
- **Text storage**: 10^6 × 2 KB = 2 GB a day; × 365 × 5 ≈ **3.6 TB** before replication. Fits in one database cluster.
- **Photo storage**: 10^6 × 500 KB = 500 GB a day; × 1825 ≈ **900 TB**. Object storage, not the database.
- **Photo bandwidth at peak**: 10,000 views/s × 500 KB = 5 GB/s. That's a CDN's job.

Conclusions to say aloud: the database handles text easily; photos go to object storage behind a CDN; the read path needs
caching; writes are modest.

## Does it fit on one machine?

A single modern server handles roughly thousands to tens of thousands of simple requests per second, holds hundreds of GB of
RAM and tens of TB of SSD. If the numbers are well under those, keep the design simple (plus a replica for availability). If they're
far above, plan to partition, and say which resource forces it.

## Habits

- Round to one significant figure and powers of ten; 86,400 becomes 10^5.
- Write the units at each step.
- Separate reads from writes, and average from peak.
- Stop once the estimate has answered the design question.

> [!question]- 5 million users each send 40 messages a day. What is the average message rate?
> 5 × 10^6 × 40 = 2 × 10^8 messages a day ÷ 10^5 s = 2,000 messages per second (more at peak).

## Key takeaways

- A day is about 10^5 seconds; powers of two map to powers of ten (2^30 ≈ 10^9).
- QPS = daily actions ÷ 10^5; plan for a peak several times the average.
- Storage = items per day × size × retention, then replication.
- Separate reads and writes; the ratio decides whether to optimise caching or writes.
- Compare the results with one machine's capacity to decide how much distribution you need.
