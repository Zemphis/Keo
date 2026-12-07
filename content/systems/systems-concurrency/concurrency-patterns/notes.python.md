---
id: concurrency-patterns
version: 1
---

# Concurrency patterns

Raw threads and locks are error-prone. Most real concurrent code is built from a few patterns that put the tricky parts in
one well-tested place. They also scale up: the same shapes reappear between services in system design.

## Producer-consumer with a bounded queue

Producers create work items; consumers process them; a **queue** sits between them. **Bounded** means it has a capacity:
when full, producers block, which slows them to the consumers' pace (**back-pressure**) instead of letting memory grow
without limit.

```python
import threading
from collections import deque

class BoundedQueue:
    def __init__(self, cap: int) -> None:
        self.cap = cap
        self.q = deque()
        lock = threading.Lock()
        self.not_full = threading.Condition(lock)    # both conditions share one lock
        self.not_empty = threading.Condition(lock)

    def push(self, x) -> None:
        with self.not_full:
            self.not_full.wait_for(lambda: len(self.q) < self.cap)
            self.q.append(x)
            self.not_empty.notify()

    def pop(self):
        with self.not_empty:
            self.not_empty.wait_for(lambda: len(self.q) > 0)
            x = self.q.popleft()
            self.not_full.notify()
            return x
```

This class is the answer to "design a thread-safe blocking queue", one of the most common concurrency interview questions.
In real Python code, `queue.Queue(maxsize=cap)` is exactly this class, ready-made.

## Thread pools

Creating a thread per task is expensive and unbounded. A **thread pool** starts a fixed number of worker threads (often one
per core for CPU work, more for I/O-heavy work) that loop forever: pop a task from a shared queue, run it, repeat. Callers
just submit tasks. Python ships one: `concurrent.futures.ThreadPoolExecutor` (and `ProcessPoolExecutor` for CPU work,
which sidesteps the GIL). It caps concurrency, reuses threads and keeps the queue as the single point of coordination.

## Futures and promises

When a task produces a **result**, the caller needs a way to wait for it. A **future** is a handle to a value that will exist
later; the matching **promise** is where the worker puts it.

```python
from concurrent.futures import ThreadPoolExecutor

with ThreadPoolExecutor(max_workers=4) as pool:
    f = pool.submit(slow_square, 12)   # returns a Future at once
    # ... do other work ...
    result = f.result()                # waits if it isn't ready yet
```

## Avoid sharing instead of locking it

- **Immutable data**: objects that never change after construction can be read by any number of threads without locks.
- **Message passing**: each piece of state is owned by exactly one thread; others send it messages (through queues) rather than
  touching the state. This is the actor model, and it's how many servers stay simple.
- **Thread-local data**: each thread accumulates its own partial result; combine them once at the end.

## Thread-safe lazy initialisation

Creating something expensive on first use, exactly once, is surprisingly easy to get wrong ("double-checked locking").
Two correct tools in Python:

- **module-level initialisation**: a module's top-level code runs once, under the import lock, even if many threads
  import it at the same time;
- a **lock around the check**: `with _lock: if _config is None: _config = load()`. Note that `functools.cache` on a
  zero-argument loader is _not_ enough: two threads can both miss the cache and call `load()` twice.

## From threads to services

The same patterns appear at the system level: a **message queue** between a web tier and workers is producer-consumer; an
autoscaled worker fleet is a thread pool; a job id you poll later is a future. The trade-offs carry over too (back-pressure,
ordering, what happens when a worker dies).

## Interview question shapes

- "Design a thread-safe X" (queue, cache, counter): identify shared state, guard it, think about waiting and capacity.
- "Make three threads print in order" or "alternate between two threads": a shared turn variable, a mutex and a condition
  variable; each thread waits until it's its turn, acts, advances the turn and notifies all.
- "What's wrong with this code?": look for unguarded shared writes, check-then-act, locks held during slow calls, and
  inconsistent lock order.

> [!question]- Why make the producer-consumer queue bounded?
> So fast producers block when consumers fall behind (back-pressure), instead of the queue growing until memory runs out.

## Key takeaways

- A bounded blocking queue (a lock + two condition variables, or simply `queue.Queue(maxsize=n)`) is the core of
  producer-consumer and gives back-pressure.
- Thread pools reuse a fixed set of workers pulling tasks from a queue.
- Futures hand results back; immutability, message passing and thread-local data avoid locks entirely.
- Module-level initialisation or a lock around the check gives safe one-time initialisation.
- The same shapes scale to services: queues, worker fleets, job handles.
