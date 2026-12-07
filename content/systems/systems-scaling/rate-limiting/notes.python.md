---
id: rate-limiting
version: 1
---

# Rate limiting

A rate limiter caps how many requests a client may make in a period. It protects services from overload and abuse, keeps one
heavy user from starving others, and controls cost. "Design a rate limiter" is a common interview question in its own right,
and rate limiting is a standard component in larger designs.

## Why and where

- **Protection**: a buggy client in a retry loop, a scraper, a credential-stuffing attack.
- **Fairness**: per-customer quotas on a shared API.
- **Cost**: calls to an expensive downstream (SMS, a paid API, a GPU model).

Limits are keyed by **user id**, **API key**, **IP address** (for anonymous traffic, though many users can share one IP behind
NAT), or by endpoint (a stricter limit on login attempts). They're usually enforced at the **API gateway** or load balancer, before
requests reach application servers, with finer limits inside services where needed.

## The algorithms

Example limit: 100 requests per minute.

| Algorithm                  | How it works                                                                                         | Accuracy                                               | Memory per client                 |
| -------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | --------------------------------- |
| **Fixed window**           | Count requests per calendar minute; reject once the count exceeds 100                                | Allows bursts at boundaries: 100 at 0:59 + 100 at 1:00 | One counter                       |
| **Sliding window log**     | Keep the timestamp of every request; count those in the last 60 s                                    | Exact                                                  | One entry per request (up to 100) |
| **Sliding window counter** | Weight the previous window's count by how much of it overlaps the last 60 s, plus the current count  | Close approximation                                    | Two counters                      |
| **Token bucket**           | A bucket holds up to B tokens and refills at r per second; each request takes a token or is rejected | Allows bursts up to B, average rate r                  | A token count and a timestamp     |
| **Leaky bucket**           | Requests join a queue drained at a fixed rate; when full, new requests are dropped                   | Smooth output, no bursts                               | A queue (or a counter)            |

The sliding window counter estimate, 15 seconds into the current minute:

$$\text{count} \approx \text{current} + \text{previous} \times \tfrac{45}{60}.$$

**Token bucket** is the most common choice for APIs: it's cheap, allows short bursts (a page load firing several calls at once),
and still enforces the long-run rate. Refill lazily: on each request, add `elapsed × r` tokens (up to `B`) before checking.

```python
from dataclasses import dataclass

@dataclass
class Bucket:
    tokens: float
    last: float

def allow(b: Bucket, now: float, rate: float, capacity: float) -> bool:
    b.tokens = min(capacity, b.tokens + (now - b.last) * rate)
    b.last = now
    if b.tokens < 1:
        return False
    b.tokens -= 1
    return True
```

## Distributed rate limiting

With many gateway servers, each must see the same count for a client:

- keep counters in a **shared store** such as Redis, updated with atomic operations (increment with expiry, or a small script that
  does the token-bucket arithmetic atomically) to avoid read-modify-write races;
- the shared store adds a network hop per request; to reduce it, servers can keep **local** buckets with a share of the limit and
  synchronise periodically, accepting slight inaccuracy;
- decide what happens if the store is down: **fail open** (allow traffic, risk overload) or **fail closed** (reject, risk an
  outage). Most choose fail open for ordinary limits.

## Responding to limited clients

Return **429 Too Many Requests** with a `Retry-After` header saying when to try again, and often headers showing the limit and
remaining quota. Well-behaved clients back off with exponential delays and jitter. For abuse, you might instead silently drop or
slow responses.

> [!question]- With a fixed window of 100 per minute, how many requests can a client get through in two seconds?
> Up to 200: 100 in the last second of one window and 100 in the first second of the next.

## Key takeaways

- Rate limits protect services, enforce fairness and control cost; key them by user, API key, IP or endpoint.
- Fixed windows are simple but allow boundary bursts; sliding logs are exact but memory-heavy; sliding counters approximate cheaply.
- Token bucket allows bursts up to the bucket size at an average refill rate: the usual API choice. Leaky bucket smooths output.
- Distributed limits need atomic updates in a shared store, or local buckets with periodic sync; decide fail-open vs fail-closed.
- Reject with 429 and Retry-After.
