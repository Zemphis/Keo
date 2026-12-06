---
id: network-layers
version: 1
---

# How the internet is layered

Networking is built in layers, each solving one problem and relying on the layer below. You don't need the full textbook
model for interviews, but you do need to know which layer does what, so you can reason about addresses, ports, lost packets
and latency.

## The layers that matter

| Layer        | Job                                                         | Unit               | Addresses       | Examples                   |
| ------------ | ----------------------------------------------------------- | ------------------ | --------------- | -------------------------- |
| Application  | What the programs say to each other                         | Message            | URLs, hostnames | HTTP, DNS, SMTP, WebSocket |
| Transport    | Connect two **programs**; reliability if wanted             | Segment / datagram | Ports           | TCP, UDP, QUIC             |
| Network (IP) | Get packets from one **machine** to another across networks | Packet             | IP addresses    | IPv4, IPv6                 |
| Link         | Move frames across one physical hop                         | Frame              | MAC addresses   | Ethernet, Wi-Fi            |

Each layer wraps the one above: an HTTP request is carried in TCP segments, carried in IP packets, carried in Ethernet frames.
Each router along the way unwraps up to the IP layer, decides where to send the packet next, and wraps it for the next hop.

## IP addresses and ports

- An **IP address** identifies a network interface: IPv4 has 32 bits (about 4.3 billion addresses, written `203.0.113.7`);
  IPv6 has 128 bits.
- A **port** (16 bits, 0 to 65535) identifies a program on that machine. Servers listen on well-known ports (443 for HTTPS,
  53 for DNS); clients use a temporary port chosen by the operating system.
- A connection is identified by the 4-tuple (source IP, source port, destination IP, destination port).

## Routing

No machine knows the whole path. Each **router** has a table mapping address ranges to the next hop and forwards each packet
independently. Between large networks, routing policy is exchanged with BGP. Packets of the same connection may take
different paths.

## NAT

IPv4 addresses ran out, so homes and offices share one public address among many devices. A **NAT** router rewrites outgoing
packets' source address and port to its own public ones and remembers the mapping so replies find their way back. A side
effect: devices behind NAT can't easily accept incoming connections, which is why peer-to-peer apps need relay servers or hole
punching.

## Packets are unreliable

IP is **best effort**. A packet can be:

- **lost** (a congested router's queue overflows, a wireless glitch),
- **reordered** (different paths, different delays),
- **duplicated** (a retransmission at a lower layer),
- **corrupted** (caught by checksums and dropped).

Anything that needs reliability, like TCP, builds it on top.

## Bandwidth, latency and throughput

- **Latency**: how long one bit takes to arrive. Bounded below by the speed of light in fibre (about 200,000 km/s, roughly 5 ms
  per 1000 km one way).
- **Round-trip time (RTT)**: there and back. A request-response needs at least one RTT; a new TLS connection needs more.
- **Bandwidth**: the link's capacity in bits per second. **Throughput**: what you actually achieve, limited by the slowest
  link, congestion and protocol overhead.

A wider pipe doesn't help a chatty protocol that waits for a reply before every step: then RTT dominates. Batching requests
and reusing connections attacks latency; compression and parallel transfers attack bandwidth limits.

> [!question]- A request crosses 6000 km of fibre each way. What is the minimum round-trip time?
> About 60 ms: 12,000 km at roughly 200,000 km/s, before any processing or queuing.

## Key takeaways

- Application (HTTP, DNS) over transport (TCP, UDP: ports) over IP (machines: addresses) over link (one hop).
- A connection is identified by source and destination IP and port.
- Routers forward packets hop by hop; NAT lets many devices share one public IPv4 address.
- IP may lose, reorder, duplicate or corrupt packets; reliability is added above.
- Latency and RTT are bounded by physics; bandwidth is capacity; chatty protocols are RTT-bound.
