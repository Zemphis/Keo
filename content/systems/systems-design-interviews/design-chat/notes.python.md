---
id: design-chat
version: 1
---

# Walkthrough: a chat service

A chat service delivers messages between users in real time, keeps history, and shows who's online. Unlike most web systems, the
server must **push** data to clients the moment it arrives, so the design centres on long-lived connections and on routing each
message to wherever the recipient is connected.

## 1. Requirements

Functional: one-to-one and group chats (groups up to a few hundred members); real-time delivery; offline users receive messages
later (and a push notification); message history on any device; online presence; delivered and read receipts.

Non-functional: low latency (under a few hundred milliseconds end to end); messages are never lost; order within a conversation is
preserved; very high connection counts.

## 2. Estimates

Assume 100 million daily users, 40 messages each per day, 100 bytes per message.

- Messages: 4 × 10^9 a day ÷ 10^5 = **40,000/s** average, more at peak.
- Storage: 4 × 10^9 × 100 B = **400 GB a day**, about 150 TB a year before replication.
- Concurrent connections: perhaps 30 million at peak. At around 100,000 connections per server, that's about **300 connection
  servers**.

## 3. Connections

HTTP request-response can't push. Options:

- **polling** every few seconds: simple, wasteful, adds latency;
- **long polling**: the server holds each request until a message arrives; better, but reconnecting after every message is
  clumsy;
- **WebSockets**: one persistent, two-way connection per client. The standard choice.

**Connection servers** (gateways) hold the WebSockets. They're stateful (each knows which users are connected to it), so a
**session registry** (an in-memory store) maps `user_id → connection server`. When a user connects, the server records the
mapping; when they disconnect, it's removed (or expires via heartbeats).

## 4. Sending and delivering a message

1. Alice's client sends the message over its WebSocket, with a client-generated id (for deduplication on retry).
2. Her connection server hands it to the **chat service**, which assigns a server-side **sequence number** within the conversation
   and **persists** it.
3. Only after it's stored does Alice get an acknowledgement (the "sent" tick).
4. For each recipient: look up their connection server in the registry. If online, forward the message there and down the
   WebSocket; the client acknowledges ("delivered"). If offline, the message waits in storage, and a **push notification** is sent.
5. When a recipient reconnects, the client asks for everything after the last sequence number it has seen and catches up.

Decoupling steps 2 and 4 with a message queue absorbs spikes and lets delivery retry independently.

## 5. Ordering and ids

Clocks on different machines disagree, so timestamps alone can misorder messages. Use a **per-conversation sequence number**
assigned by the service that owns the conversation (conversations are partitioned so one owner orders each). Clients display by
sequence number and use it to detect gaps. Globally unique, roughly time-sortable message ids (timestamp + machine id + counter) are
useful for storage keys.

## 6. Storage

Access pattern: write-heavy; reads are "latest N messages in conversation X" and "messages after sequence S".

A **wide-column store** partitioned by `conversation_id` and clustered by sequence number fits exactly: each read is one partition,
sequential. Users' conversation lists (with last message and unread count) are a separate table keyed by `user_id`. Media go to
object storage, with references in messages.

## 7. Group chats

A message to a 300-member group fans out to 300 recipients: look up each member's connection server and forward (batched per
server). The message is stored once per group, not once per member. For very large channels, switch to pull: clients fetch new
messages when they open the channel rather than receiving pushes.

## 8. Presence and receipts

- **Presence**: clients send heartbeats every few seconds; a user is online while heartbeats arrive. Store presence in memory with
  expiry. Broadcast changes only to users who have that contact open, and throttle them; presence is fan-out-heavy and can tolerate
  staleness.
- **Receipts**: "delivered" and "read" are small messages flowing back on the same path, stored as the highest sequence number each
  member has received or read per conversation.

## Bottlenecks and failures

- A connection server dies: its clients reconnect (to another server via the load balancer), re-register, and catch up from their
  last sequence number. Nothing is lost because messages were stored before delivery.
- Duplicate sends after a retry: the client-generated id deduplicates them.
- Hot groups: batch fan-out, rate-limit senders, switch to pull for huge channels.

> [!question]- Why must the message be stored before Alice sees the "sent" tick?
> If the server crashed after acknowledging but before storing, the message would be lost while Alice believes it was sent.

## Key takeaways

- WebSockets on stateful connection servers, with a registry mapping users to servers.
- Persist first, then acknowledge, then deliver; offline users catch up by sequence number and get push notifications.
- Order by per-conversation sequence numbers, not wall-clock time; deduplicate retries with client ids.
- Wide-column storage partitioned by conversation and clustered by sequence.
- Group messages are stored once and fanned out; presence uses heartbeats and tolerates staleness.
