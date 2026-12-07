---
id: design-news-feed
version: 1
---

# Walkthrough: a social feed

Users post updates and see a home feed of posts from the accounts they follow, newest (or most relevant) first. The interesting
part is the feed itself: building it for every read is too slow, building it on every write is too expensive for popular accounts.
The answer is a hybrid, and explaining why is the core of this interview.

## 1. Requirements

Functional: create a post (text, optional images); follow and unfollow; read a home feed of followed accounts' posts, paginated.

Non-functional: the feed loads fast (under about 200 ms); availability matters more than perfect freshness (a post appearing a few
seconds late is fine); very read-heavy.

## 2. Estimates

Assume 200 million daily users, each opening the feed 10 times and posting once every 5 days; on average a user follows 200
accounts.

- Feed reads: 2 × 10^9 a day ÷ 10^5 = **20,000/s**, peaking near 100,000/s.
- Posts: 4 × 10^7 a day ÷ 10^5 = **400/s**.
- If every post were copied to every follower's feed: 400 × 200 = **80,000 feed inserts/s** on average, and far more for popular
  accounts.

## 3. API and data model

```text
POST /posts                      { text, mediaIds }
POST /users/{id}/follow
GET  /feed?cursor=...&limit=20
```

- `posts(post_id, author_id, created_at, text, media_urls)`, sharded by `author_id`;
- `follows(follower_id, followee_id)`, stored both ways (who I follow; who follows me);
- `feeds(user_id → list of post_ids)`, a precomputed feed per user, kept in a cache-like store.

Post ids that sort by time (a timestamp in the high bits plus a sequence and machine id) make "newest first" and cursors simple.

## 4. Fan-out on write vs fan-out on read

|              | Fan-out on write (push)                                                | Fan-out on read (pull)                                   |
| ------------ | ---------------------------------------------------------------------- | -------------------------------------------------------- |
| On post      | Insert the post id into every follower's feed list                     | Store the post only                                      |
| On feed read | Read one precomputed list                                              | Fetch recent posts from every followed account and merge |
| Read cost    | Very low                                                               | High: hundreds of lookups per feed load                  |
| Write cost   | Proportional to the follower count                                     | Constant                                                 |
| Problem      | An account with 50 million followers means 50 million inserts per post | Slow feeds for users who follow many accounts            |

**Hybrid**: push for ordinary accounts (most have few followers, so inserts are cheap); **pull** for the small number of accounts
with huge followings. At read time, take the precomputed feed and merge in recent posts from the few celebrity accounts the user
follows. Also skip pushing to inactive users, whose feeds can be rebuilt on demand when they return.

Fan-out runs **asynchronously**: the post is saved, a message goes to a queue, and fan-out workers update follower feeds.

## 5. Feed storage and caching

- Precomputed feeds hold only **post ids** (and maybe author ids and timestamps), capped at a few hundred entries per user, in an
  in-memory store keyed by user id.
- Feed reads then **hydrate** ids into full posts through a post cache (hot posts are read millions of times) and fetch author
  profiles from a user cache.
- Like and comment counts change constantly: read them from separate counters, eventually consistent.

## 6. Ranking

Chronological is simplest. Ranked feeds collect candidates (the precomputed list plus celebrity posts), score each (author
affinity, engagement, recency, content type) with a model, and sort. Keep ranking a separate stage so it can evolve without changing
storage.

## 7. Pagination

Use **cursors**: the client sends the id (or score) of the last item it saw, and the server returns the next items after it. Offsets
break when new posts arrive at the top (items repeat or are skipped).

## 8. Media

Images and video go to **object storage** via upload URLs; posts store only references. A **CDN** serves media to users worldwide.
Resizing and transcoding run asynchronously from a queue.

## Bottlenecks and failures

- Fan-out backlog after a big event: queue it, prioritise active users, let feeds be a little late.
- Feed cache loss: rebuild a user's feed on demand by pulling from followed accounts (slower, but correct).
- Hot posts: cache them aggressively; counters for likes are sharded.

> [!question]- Why not use fan-out on write for every account?
> An account with tens of millions of followers would trigger tens of millions of feed inserts per post; pulling those few accounts'
> posts at read time is far cheaper.

## Key takeaways

- Fan-out on write makes reads cheap but writes scale with follower count; fan-out on read is the reverse.
- Hybrid: push for ordinary accounts, pull for celebrities, skip inactive users; fan out asynchronously via a queue.
- Store post ids in precomputed feeds and hydrate them through post and user caches.
- Paginate with cursors; time-sortable ids help.
- Media in object storage behind a CDN; counts and ranking are separate, eventually consistent stages.
