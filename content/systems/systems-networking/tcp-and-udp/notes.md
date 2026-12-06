---
id: tcp-and-udp
version: 1
---

# TCP and UDP

The two classic transport protocols make opposite trade-offs. TCP turns unreliable packets into a reliable, ordered stream
at the cost of setup time and some latency; UDP sends independent datagrams with almost no overhead and no guarantees.
Knowing how TCP achieves its guarantees explains most of its performance quirks.

## TCP's guarantees

TCP gives two programs a **reliable, ordered byte stream** in each direction: every byte arrives, once, in the order sent, or
the connection reports an error. It also avoids overwhelming the receiver or the network.

## The three-way handshake

Before data flows, the two sides agree on starting sequence numbers:

1. Client → server: **SYN** (my sequence numbers start at x).
2. Server → client: **SYN-ACK** (mine start at y; I got yours).
3. Client → server: **ACK** (I got yours).

That's one full round trip before the first request byte can be sent. With TLS on top, add one more round trip (TLS 1.3) or two
(older versions). That's why opening connections is expensive and **reusing** them matters.

## Sequence numbers, acknowledgements, retransmission

- Every byte has a **sequence number**; the receiver uses them to put segments back in order and drop duplicates.
- The receiver sends **acknowledgements**: "I have everything up to byte n".
- If an acknowledgement doesn't arrive in time (or duplicate ACKs signal a gap), the sender **retransmits**.

## Flow control and congestion control

- **Flow control**: the receiver advertises a **window**, how many more bytes it can buffer. The sender never has more than
  that unacknowledged, so a slow receiver isn't flooded.
- **Congestion control**: the sender also limits itself to protect the network. It starts slowly (**slow start**), grows its
  sending rate while ACKs come back, and backs off sharply when it detects loss. New connections therefore start slow, another
  reason to reuse warm connections.

## Head-of-line blocking

Because TCP delivers bytes strictly in order, one lost segment holds back everything after it until the retransmission
arrives, even data that has already been received. For a single stream that's what you want; for several independent streams
multiplexed over one connection (as in HTTP/2) a single loss stalls all of them.

## UDP

UDP sends **datagrams**: independent messages with source and destination ports and a checksum. No handshake, no ordering, no
retransmission, no congestion control. Each datagram arrives once, or not at all (or occasionally twice, or out of order).

When UDP is the better choice:

- **Real-time audio, video and games**: a late packet is useless; better to skip it than to stall waiting for it.
- **DNS**: one small question, one small answer; a handshake would double the latency. The client simply retries on timeout.
- **Building your own protocol**: QUIC (under HTTP/3) runs over UDP to get reliability per stream, without head-of-line blocking
  across streams, and faster connection setup.

|                           | TCP                                 | UDP                                  |
| ------------------------- | ----------------------------------- | ------------------------------------ |
| Setup                     | Handshake (1 RTT)                   | None                                 |
| Delivery                  | Reliable, ordered                   | Best effort                          |
| Boundaries                | Byte stream (no message boundaries) | Each datagram is a message           |
| Flow / congestion control | Yes                                 | No (the application must be careful) |
| Typical uses              | Web, APIs, databases, file transfer | Media, games, DNS, QUIC              |

## Connection costs in practice

- **Keep-alive**: reuse one TCP (and TLS) connection for many HTTP requests.
- **Connection pools**: services keep warm connections to their databases and to each other.
- Each open connection costs memory on both sides, so servers tune timeouts for idle connections.

> [!question]- TCP is a byte stream. What does that mean for an application sending 100-byte messages?
> The receiver may read them merged or split at arbitrary points, so the application must add its own framing (a length
> prefix or delimiter).

## Key takeaways

- TCP: reliable, ordered byte stream via handshake, sequence numbers, ACKs and retransmission.
- Flow control protects the receiver; congestion control protects the network (slow start, back-off on loss).
- In-order delivery causes head-of-line blocking after a loss.
- UDP: datagrams with no guarantees and no setup; best for real-time media, games, DNS and custom protocols like QUIC.
- New connections cost round trips and start slow, so keep-alive and pooling matter.
