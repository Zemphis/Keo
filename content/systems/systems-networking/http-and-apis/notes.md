---
id: http-and-apis
version: 1
---

# HTTP and APIs

HTTP is the language of the web and of most service-to-service APIs. Design interviews expect you to sketch an API with
sensible methods, status codes and pagination, and to know when something other than request-response is the better fit.

## Requests and responses

A request has a **method**, a **path**, **headers** and an optional **body**; a response has a **status code**, headers and an
optional body.

```text
GET /courses/42/lessons?limit=20 HTTP/1.1
Host: api.example.com
Accept: application/json
Authorization: Bearer <token>
```

## Methods, safety and idempotency

| Method | Meaning                      | Safe | Idempotent      |
| ------ | ---------------------------- | ---- | --------------- |
| GET    | Read a resource              | Yes  | Yes             |
| POST   | Create, or trigger an action | No   | No              |
| PUT    | Replace a resource entirely  | No   | Yes             |
| PATCH  | Partially update             | No   | Not necessarily |
| DELETE | Remove                       | No   | Yes             |

- **Safe**: doesn't change server state (can be prefetched or cached).
- **Idempotent**: doing it twice has the same effect as once, so a client can safely **retry** after a timeout. POST isn't, so
  payment APIs accept an **idempotency key**: the server remembers the key and returns the original result for a repeat.

## Status code families

| Family | Meaning                 | Common codes                                                                                         |
| ------ | ----------------------- | ---------------------------------------------------------------------------------------------------- |
| 2xx    | Success                 | 200 OK, 201 Created, 204 No Content                                                                  |
| 3xx    | Redirect / not modified | 301 Moved Permanently, 302 Found, 304 Not Modified                                                   |
| 4xx    | The client's fault      | 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 409 Conflict, 429 Too Many Requests |
| 5xx    | The server's fault      | 500 Internal Server Error, 502 Bad Gateway, 503 Service Unavailable, 504 Gateway Timeout             |

401 means "who are you?" (not authenticated); 403 means "I know who you are, and no".

## Statelessness and cookies

HTTP is **stateless**: each request carries everything needed to handle it. Login state travels in a **cookie** or a token in
the `Authorization` header. Statelessness is what lets any server behind a load balancer handle any request.

## HTTPS

TLS encrypts the connection and authenticates the server with a certificate. It protects the content, headers and full URL
path from eavesdropping and tampering. It doesn't hide which **host** you're connecting to, and it says nothing about whether
the server itself is trustworthy.

## REST resource design

- Nouns for resources, methods for actions: `GET /users/7/orders`, `POST /orders`, not `POST /getOrdersForUser`.
- Plural collections, ids in the path, filters in the query string.
- **Pagination** for lists: **offset** (`?offset=40&limit=20`) is simple but slow for deep pages and skips or repeats items when
  data shifts; **cursor** (`?after=<opaque id>&limit=20`) is stable and efficient, the usual choice for feeds.
- **Versioning**: in the path (`/v2/...`) or a header; never break existing clients silently.

## Beyond request-response

| Need                                                              | Option                                                        |
| ----------------------------------------------------------------- | ------------------------------------------------------------- |
| Efficient internal service calls with typed schemas               | gRPC (HTTP/2, binary protocol buffers, streaming)             |
| Server pushes updates continuously, both directions (chat, games) | WebSockets                                                    |
| Occasional server updates without WebSockets                      | Long polling: the server holds the request until there's news |
| One-way stream from server to browser                             | Server-sent events                                            |

## HTTP versions in one paragraph

HTTP/1.1 sends one request at a time per connection (browsers open about six connections per host). **HTTP/2** multiplexes
many requests as streams over one TCP connection with compressed headers, but one lost packet stalls all streams
(head-of-line blocking in TCP). **HTTP/3** runs over **QUIC** on UDP, giving each stream independent loss recovery and faster
connection setup.

> [!question]- A client times out on POST /payments. Why is retrying dangerous, and what fixes it?
> The first request may have succeeded, so a retry could charge twice. An idempotency key lets the server recognise the retry
> and return the original result.

## Key takeaways

- GET is safe and idempotent; PUT and DELETE are idempotent; POST is neither (use idempotency keys for safe retries).
- 2xx success, 3xx redirect, 4xx client error, 5xx server error; 401 unauthenticated vs 403 forbidden.
- HTTP is stateless; cookies or tokens carry identity.
- REST: nouns and methods, cursor pagination for feeds, explicit versioning.
- gRPC for internal calls, WebSockets for two-way push; HTTP/2 multiplexes, HTTP/3 avoids TCP's head-of-line blocking.
