---
id: dns-and-a-request
version: 1
---

# What happens when you load a page

"What happens when you type a URL and press Enter?" is a favourite because it touches every layer. A strong answer walks the
steps in order, names where each can be cached, and mentions where it can fail. Here is the walkthrough for
`https://shop.example.com/cart`.

## 1. Parse the URL

The browser splits it into scheme (`https`, so port 443 and TLS), host (`shop.example.com`) and path (`/cart`). If the
browser has a fresh cached copy of the page, it may stop right here.

## 2. DNS: find the IP address

The host name must become an IP address. Each cache is checked in turn:

1. the **browser's** DNS cache,
2. the **operating system's** cache (and the hosts file),
3. the **recursive resolver** (run by the ISP, the company, or a public service), which has its own large cache.

On a full miss, the resolver walks the hierarchy:

- a **root server** says which servers handle `.com`;
- a **TLD server** for `.com` says which servers are **authoritative** for `example.com`;
- the **authoritative server** returns the record: `shop.example.com A 203.0.113.10`.

Each answer carries a **TTL** saying how long it may be cached. Short TTLs let operators move traffic quickly (failover,
migrations); long TTLs mean fewer lookups. DNS usually runs over UDP, since it's one small question and one small answer.

DNS is also a routing tool: a **geo-DNS** or CDN answers with the address of a server near the user.

## 3. Connect: TCP and TLS

- **TCP handshake** with the IP on port 443: one round trip.
- **TLS handshake**: the server presents a certificate for `shop.example.com`, the browser verifies it against trusted
  authorities, and both sides agree on keys: one more round trip with TLS 1.3.

With HTTP/3 the transport and TLS handshakes are combined over QUIC. A reused connection skips this step entirely.

## 4. Send the HTTP request

```text
GET /cart HTTP/2
Host: shop.example.com
Cookie: session=...
```

On the way it may pass through:

- a **CDN edge** that answers cached content directly;
- a **load balancer** that terminates TLS and picks a healthy server;
- a **reverse proxy** or API gateway (rate limiting, authentication, routing).

## 5. The server builds the response

The application server reads the session, queries caches and databases, perhaps calls other services, and renders HTML (or
JSON for an app). This is where most of the system design discussion lives.

## 6. The response comes back

Status code, headers (`Content-Type`, `Cache-Control`, `Set-Cookie`) and the body, typically compressed.

## 7. The browser renders

The browser parses the HTML into a DOM, discovers sub-resources (CSS, JavaScript, images, fonts) and fetches them, often from a
CDN, over the same or new connections (each going through DNS and connection set-up again if it's a new host). It builds the
layout and paints. JavaScript may then make further API calls.

## Where it can be slow or fail

| Step         | Caches                               | Typical failures                              |
| ------------ | ------------------------------------ | --------------------------------------------- |
| DNS          | Browser, OS, resolver (TTL)          | Wrong or stale records, resolver outage       |
| TCP / TLS    | Connection reuse, session resumption | Expired certificate, blocked port, long RTT   |
| Request path | CDN, reverse proxy                   | Overloaded or unhealthy servers (502/503/504) |
| Server       | Application and database caches      | Slow queries, dependency timeouts             |
| Rendering    | Browser cache for assets             | Huge scripts, many separate hosts             |

> [!question]- Which steps does a second visit to the same page a minute later usually skip?
> DNS (cached), possibly the TCP and TLS handshakes (connection kept alive or session resumed), and static assets served from the
> browser cache.

## Key takeaways

- URL parsing → DNS → TCP + TLS → HTTP request through CDN, load balancer and proxies → server → response → rendering.
- DNS checks browser, OS and resolver caches, then root, TLD and authoritative servers; TTLs control caching.
- Each new connection costs round trips; reuse avoids them.
- CDNs and caches can answer at many points along the way.
- Mention both caching and failure points for each step.
