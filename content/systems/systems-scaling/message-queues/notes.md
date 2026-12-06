---
id: message-queues
version: 1
---

# Message queues and async processing

Not every piece of work belongs inside the request that triggered it. Sending emails, resizing images, updating search indexes
and generating reports are slow and can fail independently. A **message queue** lets the request hand off the work and return
quickly, while **workers** do it in the background at their own pace.

## The basic shape

1. The web server receives a request, does the essential part (save the order), **publishes** a message ("order 81 placed") and
   responds.
2. The queue stores the message durably.
3. A **consumer** (worker) takes it, does the work (send the receipt, notify the warehouse) and **acknowledges** it.

Benefits:

- **Lower latency** for users: the slow part happens later.
- **Decoupling**: producers don't know who consumes or how many consumers exist.
- **Load levelling**: a spike piles up in the queue instead of overwhelming downstream services; workers drain it steadily.
- **Resilience**: if a worker or downstream service is down, messages wait instead of being lost.

## Work queues vs pub/sub

- **Work queue** (point-to-point): each message goes to **one** of the competing workers. Add workers to go faster.
- **Publish-subscribe**: each message goes to **every** subscriber group. "Order placed" can drive the receipt email, the
  warehouse and analytics independently, each with its own workers.

Log-based systems (Kafka-style) keep messages in an append-only, partitioned log that each consumer group reads at its own
position, so messages can be replayed; traditional brokers (RabbitMQ-style, SQS-style) delete a message once it's acknowledged.

## Delivery guarantees

| Guarantee        | What can happen                        | How                                                                |
| ---------------- | -------------------------------------- | ------------------------------------------------------------------ |
| At most once     | Messages may be lost, never duplicated | Acknowledge before processing                                      |
| At least once    | Never lost, may be delivered twice     | Acknowledge after processing; redeliver on timeout                 |
| Effectively once | Processed exactly once in effect       | At least once + idempotent consumers (or transactional processing) |

At least once is the usual default: a worker that crashes after doing the work but before acknowledging will see the message
again. So consumers must be **idempotent**: record processed message ids, or make the effect naturally repeatable ("set status
to shipped").

## Ordering

A single queue with many parallel consumers doesn't preserve order. Log-based systems guarantee order **within a partition**:
choose the partition by a key (the order id, the user id) so all messages about one entity are processed in sequence, while
different entities proceed in parallel.

## Back-pressure and failure handling

- **Back-pressure**: if consumers fall behind, the queue grows. Monitor its depth and the age of the oldest message; scale
  workers, or slow or reject producers when it's too long.
- **Retries** with exponential back-off for transient failures.
- **Dead-letter queue**: after several failed attempts, move the message aside so one "poison" message doesn't block the rest,
  and alert someone to inspect it.
- **Visibility timeout**: a message taken by a worker is hidden for a while; if not acknowledged in time, it reappears for another
  worker.

## Batch processing and MapReduce

For huge offline jobs (counting word frequencies across all documents, building a search index, daily reports), the classic model
is **MapReduce**:

1. **Map**: each machine processes a chunk of input and emits key-value pairs (`word → 1`).
2. **Shuffle**: pairs are grouped by key and each key's values are sent to one machine.
3. **Reduce**: each key's values are combined (`word → total`).

The framework handles distribution and retries of failed tasks. Modern engines (Spark-style) generalise it with more operators and
in-memory steps, but the map-shuffle-reduce shape is still the mental model.

> [!question]- A worker charges a card, then crashes before acknowledging the message. What happens, and how do you avoid a double charge?
> The message is redelivered and processed again. Make the consumer idempotent: store the payment's idempotency key and skip
> it if already charged.

## Key takeaways

- Queues move slow or failure-prone work out of requests: lower latency, decoupling, load levelling, resilience.
- Work queues give each message to one worker; pub/sub gives it to every subscriber group.
- At-least-once delivery plus idempotent consumers gives effectively-once processing.
- Order is kept within a partition; partition by entity key.
- Watch queue depth, retry with back-off, and send poison messages to a dead-letter queue.
- MapReduce: map, shuffle by key, reduce, for large offline batch jobs.
