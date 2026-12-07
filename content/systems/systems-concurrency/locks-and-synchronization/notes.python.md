---
id: locks-and-synchronization
version: 1
---

# Locks and synchronization

Once you've found the critical sections, you need tools that let threads take turns safely and wait for each other
efficiently. This lesson covers locks, condition variables, semaphores and read-write locks, and what locking costs.

## Locks and `with`

A **lock** (mutex, for mutual exclusion) lets only one thread at a time hold it. Others that try to acquire it block until
it's released.

```python
import threading

lock = threading.Lock()
count = 0

def add() -> None:
    global count
    with lock:            # acquires here
        count += 1
                          # releases here, on every path out, exceptions included
```

Avoid calling `lock.acquire()` and `lock.release()` by hand: an early `return` or an exception would leave the lock held
forever. The `with` statement releases it on every way out of the block. `threading.RLock` is a re-entrant lock: the
thread holding it may acquire it again (useful when a locked method calls another locked method).

Every access to the shared data, **reads included**, must hold the same lock. A reader without the lock can see a
half-updated object.

## Condition variables

A thread often needs to wait until some **condition** holds ("the queue isn't empty"). Spinning in a loop wastes a core;
sleeping for a while is slow and imprecise. A **condition variable** lets a thread sleep until another thread signals that
the condition may have changed.

```python
from collections import deque

cv = threading.Condition()           # owns a lock
q = deque()

def produce(x: int) -> None:
    with cv:
        q.append(x)
        cv.notify()

def consume() -> int:
    with cv:
        cv.wait_for(lambda: len(q) > 0)   # releases the lock while sleeping, reacquires on wake
        return q.popleft()
```

Always wait with a **condition** (`wait_for`, or a `while` loop around `wait`): threads can wake **spuriously** without a
notify, and another consumer may have taken the item between the notify and the wake-up. In practice, `queue.Queue`
already packages exactly this producer-consumer pattern: `q.put(x)` and `q.get()` (which blocks while the queue is empty).

## Semaphores

A **semaphore** holds a count. `acquire` decrements it, blocking while it's 0; `release` increments it. A counting
semaphore limits how many threads use a resource at once (say, at most 10 database connections): `threading.Semaphore(10)`,
used with `with sem:`. A lock is like a semaphore of 1 that must be released by the thread that acquired it.

## Read-write locks

When reads vastly outnumber writes, a **read-write lock** lets many readers hold it together while a writer gets exclusive
access. Python's standard library has none (you can build one from a `Condition`), and under the GIL it rarely pays off:
readers don't run Python code in parallel anyway. In C++ it's `std::shared_mutex`. Either way, it pays off only when the
read sections are long enough to outweigh its extra bookkeeping.

## The costs of locking

- **Contention**: when many threads want the same lock, they queue and the code runs serially, no matter how many cores exist.
- **Granularity**: one big lock is simple but serialises everything; many fine-grained locks (one per bucket or per account)
  allow parallelism but are harder to get right and invite deadlock.
- **Holding time**: never do slow work (I/O, network calls) while holding a lock. Copy what you need, release, then work.

> [!question]- Why must cv.wait be given a predicate or wrapped in a loop?
> Spurious wakeups happen, and another thread may consume the condition first, so the condition must be rechecked after
> every wake.

## Key takeaways

- A lock admits one thread at a time; hold it with `with lock:` so it's always released.
- All accesses to shared data, reads too, must hold the same lock.
- Condition variables let threads sleep until signalled; always recheck the condition after waking (`wait_for`).
  `queue.Queue` does this for you.
- Semaphores limit concurrent access to N; read-write locks let readers share and writers exclude.
- Contention serialises threads; keep critical sections short and choose lock granularity deliberately.
