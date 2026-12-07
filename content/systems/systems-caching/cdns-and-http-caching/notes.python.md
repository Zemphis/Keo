---
id: cdns-and-http-caching
version: 1
---

# CDNs and HTTP caching

The fastest request is one that never leaves the user's device; the next fastest is one answered a few kilometres
away instead of an ocean away. Content delivery networks and HTTP cache headers are how web systems get there, and
"how would you make this fast for users worldwide?" is a common system design follow-up.

## What a CDN does

A **content delivery network** is a set of servers (**points of presence**, or edges) spread around the world. Users
are routed to a nearby edge, usually by DNS or anycast. The edge:

- answers from its cache when it has a fresh copy, cutting the round trip from perhaps 150 ms to 10–20 ms;
- otherwise fetches from your **origin** server, caches the response, and serves it;
- **shields the origin**: a million users requesting the same image cause roughly one origin request per edge, not
  a million.

CDNs are ideal for static assets (images, video, scripts, stylesheets, fonts). They can also cache dynamic responses
that are the same for many users (a public product page, a news article) for short periods, and many terminate TLS
close to users and absorb traffic spikes and some attacks.

## Pull versus push

|                        | Pull CDN                                              | Push CDN                                          |
| ---------------------- | ----------------------------------------------------- | ------------------------------------------------- |
| How content gets there | the edge fetches from the origin on the first request | you upload content to the CDN ahead of time       |
| Best for               | sites with many files and changing traffic            | large files that rarely change (video, downloads) |
| Downside               | the first request at each edge is a miss              | you manage uploads and storage                    |

Most websites use pull CDNs.

## HTTP cache headers

Browsers and CDNs decide what to cache from response headers, chiefly **`Cache-Control`**:

| Directive    | Meaning                                                                     |
| ------------ | --------------------------------------------------------------------------- |
| `max-age=N`  | the response is fresh for N seconds; reuse it without asking the server     |
| `s-maxage=N` | like max-age, but only for shared caches such as CDNs                       |
| `no-cache`   | you may store it, but must **revalidate** with the server before each reuse |
| `no-store`   | don't store it anywhere (sensitive data)                                    |
| `private`    | only the user's browser may cache it, not shared caches                     |
| `public`     | shared caches may store it                                                  |
| `immutable`  | the content will never change at this URL; don't revalidate                 |

> [!warning] no-cache is not no-store
> Despite the name, `no-cache` allows caching; it just requires a check with the server before using the copy.
> Use `no-store` for data that must never be kept, such as banking pages.

## Revalidation with ETags

When a cached response is stale (or marked `no-cache`), the client can ask "has it changed?" instead of downloading
it again. The server sends an **`ETag`** (a fingerprint of the content) with the response. Later the client sends
`If-None-Match: <etag>`; if the content is unchanged, the server replies **`304 Not Modified`** with no body, saving
the transfer. (`Last-Modified` and `If-Modified-Since` do the same with timestamps.)

## Versioned asset URLs

The standard strategy for static assets combines two ideas:

1. Put a content hash in the file name: `app.3f9a2c.js`. When the file changes, its name changes.
2. Serve those files with `Cache-Control: public, max-age=31536000, immutable` (one year).

Browsers and CDNs can then keep each file essentially forever, because a new version is a new URL. The HTML page that
refers to them gets a short max-age or `no-cache`, so users pick up new asset names quickly. No CDN purge is needed
on deploy, and users never mix old and new files.

> [!tip] Purging
> CDNs can purge (invalidate) cached URLs, but purges take time to spread to every edge. Versioned URLs make purging
> rare.

## Answering "make it fast worldwide"

A good outline:

1. Serve static assets from a CDN with hashed file names and long, immutable cache lifetimes.
2. Cache public dynamic pages at the edge for a short `s-maxage`, and use `private` or `no-store` for personalised
   or sensitive responses.
3. Use ETags so revalidations cost a `304` instead of a full download.
4. For data that must be fresh and personal, add regional application servers and database read replicas: a CDN
   can't help with what it can't cache.

> [!question]- Your JavaScript bundle is named app.js and cached for a day. You deploy a fix. What goes wrong, and how do you avoid it?
> Users keep the old app.js for up to a day, possibly alongside new HTML. Put a content hash in the name
> (app.ab12cd.js) so the fix has a new URL, and cache hashed files for a year.

## Key takeaways

- A CDN serves content from edges near users and shields the origin; pull CDNs fetch on first request.
- `Cache-Control: max-age` sets freshness; `no-cache` means revalidate; `no-store` means never store; `private`
  keeps it out of shared caches.
- ETags let clients revalidate and receive `304 Not Modified` without the body.
- Hash asset file names and cache them for a year as `immutable`; keep the HTML short-lived.
- CDNs speed up cacheable content; personalised, fresh data needs regional servers and replicas.
