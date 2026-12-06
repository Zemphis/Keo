---
id: scaling-basics
version: 1
---

# Vertical and horizontal scaling

When one server can't keep up, you either make it bigger or add more of them. Most of system design is about making the second
option possible: moving state out of the servers so that any of them can handle any request, and removing every single point
of failure.

## Scaling up vs scaling out

|              | Vertical (scale up)                                 | Horizontal (scale out)                    |
| ------------ | --------------------------------------------------- | ----------------------------------------- |
| How          | A bigger machine: more cores, RAM, faster disks     | More machines behind a load balancer      |
| Code changes | None                                                | The application must work across machines |
| Limit        | The largest machine you can buy; cost grows steeply | Practically unlimited for stateless tiers |
| Failure      | One machine is one point of failure                 | Losing one of many machines is routine    |
| Good for     | Early stages, databases that are hard to split      | Web and application tiers, large systems  |

Scaling up first is often the right call: it's simple, and modern machines are big. But every system has a point where it must
scale out.

## Stateless application servers

A server is **stateless** if it keeps nothing between requests that another server would need: no sessions in memory, no
uploaded files on its local disk. Then:

- the load balancer can send any request to any server;
- adding capacity is just starting more servers;
- a crashed server loses nothing; its requests are retried elsewhere;
- deployments can replace servers one by one.

## Where the state goes instead

| State                      | Put it in                                                               |
| -------------------------- | ----------------------------------------------------------------------- |
| Business data              | A database (replicated)                                                 |
| Sessions, short-lived data | A distributed cache such as Redis, or a signed token held by the client |
| Uploaded files, media      | Object storage (and a CDN in front)                                     |
| Background work            | A message queue                                                         |

**Sticky sessions** (the load balancer always sends a user to the same server) keep in-memory sessions working, but uneven load
and lost sessions on a server crash make them a last resort.

## Single points of failure and redundancy

A **single point of failure (SPOF)** is any component whose failure stops the whole system: one database, one load balancer, one
data centre. Remove each with **redundancy**: multiple instances, automatic failover, replicas in other zones. In an interview,
walk the diagram and ask of each box, "what happens if this dies?"

## Availability in nines

Availability is the fraction of time the system works.

| Availability      | Downtime per year | Per month (approximately) |
| ----------------- | ----------------- | ------------------------- |
| 99% ("two nines") | about 3.65 days   | about 7 hours             |
| 99.9%             | about 8.8 hours   | about 44 minutes          |
| 99.99%            | about 53 minutes  | about 4.4 minutes         |
| 99.999%           | about 5.3 minutes | about 26 seconds          |

Components in **series** multiply: two 99.9% services that both must work give about 99.8%. Redundant components in **parallel**
improve it: two independent 99% replicas, either sufficient, give $1 - 0.01^2 = 99.99\%$. That's why removing SPOFs matters more
than making each part slightly more reliable.

> [!question]- A request passes through a load balancer (99.99%), an app tier (99.95%) and a database (99.9%). Roughly what is the overall availability?
> About 99.84%: multiply the three (roughly subtract the downtimes: 0.01% + 0.05% + 0.1% = 0.16%).

## Key takeaways

- Scale up for simplicity until you can't; scale out for capacity and resilience.
- Stateless servers make scaling out and failover easy; move state to databases, caches, object storage and queues.
- Sticky sessions are a last resort.
- Find and remove single points of failure with redundancy and failover.
- Availability: each nine cuts downtime by 10×; dependencies in series multiply, redundancy in parallel helps.
