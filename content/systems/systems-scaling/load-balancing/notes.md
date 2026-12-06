---
id: load-balancing
version: 1
---

# Load balancing

A load balancer sits in front of a group of servers and spreads incoming requests across them. It's what turns "many
interchangeable servers" into one service: it hides individual machines, routes around failures and lets you add capacity
without clients noticing.

## What a load balancer does

- **Distributes** requests across healthy servers.
- **Health-checks** servers and stops sending traffic to failed ones.
- **Hides** the servers behind one address, so you can add, remove or replace them freely.
- Often **terminates TLS**, so servers behind it handle plain HTTP and certificates live in one place.

## Layer 4 vs layer 7

|           | Layer 4 (transport)          | Layer 7 (application)                                                        |
| --------- | ---------------------------- | ---------------------------------------------------------------------------- |
| Sees      | IPs and ports (TCP/UDP)      | Full HTTP: path, headers, cookies                                            |
| Routes by | Connection                   | Request (can route /api and /images differently)                             |
| Speed     | Very fast, little processing | More work per request                                                        |
| Can do    | Forward connections          | TLS termination, path-based routing, header rewrites, caching, rate limiting |

Many systems use both: a layer 4 balancer at the edge spreading connections to a fleet of layer 7 proxies.

## Algorithms

| Algorithm                            | How                                         | Good when                                      |
| ------------------------------------ | ------------------------------------------- | ---------------------------------------------- |
| Round robin                          | Each server in turn                         | Requests cost about the same                   |
| Weighted round robin                 | Bigger servers get more turns               | Servers differ in capacity                     |
| Least connections                    | Server with the fewest active connections   | Request durations vary a lot                   |
| Least response time                  | Fastest recent responses                    | Performance differs between servers            |
| Hashing (by client IP, user id, key) | The same key always goes to the same server | Locality: per-user caches, sticky behaviour    |
| Random of two choices                | Pick two at random, send to the less loaded | Simple and close to least-connections at scale |

Plain hashing (`hash(key) % n`) remaps almost every key when `n` changes; **consistent hashing** (see the sharding lesson) moves
only a small fraction.

## Health checks and failure handling

- **Active checks**: the balancer requests `/health` every few seconds; after several failures it removes the server, and adds it
  back after several successes (so a flapping server doesn't bounce in and out).
- **Passive checks**: it watches real traffic for errors and timeouts.
- **Draining**: before a deploy removes a server, stop sending new requests and let in-flight ones finish.
- A good health endpoint checks what the server needs to serve traffic, but not every downstream dependency, or one slow database
  could take every server out at once.

## Avoiding the balancer as a single point of failure

The balancer itself must be redundant:

- an **active-passive** pair sharing a floating IP: if the active one dies, the passive takes over the address;
- **active-active** balancers, with DNS returning several addresses or with anycast;
- managed cloud load balancers that are redundant internally.

## DNS and geographic load balancing

Before a request even reaches a balancer, **DNS** can spread users: return different IPs to different users, prefer the data
centre nearest the user (**geo-DNS**), and stop returning a region's address when it fails. DNS changes are slowed by caching (TTL),
so it's coarse-grained: fine for choosing a region, too slow for per-request balancing.

> [!question]- Some requests take 10 ms and some take 5 seconds. Why is least connections better than round robin here?
> Round robin keeps sending new work to a server stuck on slow requests; least connections sends it to servers with fewer
> requests in progress.

## Key takeaways

- Load balancers distribute requests, health-check servers, hide them behind one address and often terminate TLS.
- Layer 4 routes connections by IP and port; layer 7 routes requests by HTTP content.
- Round robin for uniform work, least connections for varied work, hashing for locality.
- Health checks with thresholds, draining for deploys; don't let one dependency fail every health check.
- Make the balancer redundant (active-passive, active-active); use DNS for coarse geographic routing.
