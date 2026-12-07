---
id: deadlock
version: 1
---

# Deadlock

A deadlock is a set of threads each waiting for something another one holds, so none can ever continue. The program
doesn't crash; it simply stops making progress. Interviewers want the four conditions, a way to prevent it, and the
classic illustration.

## The simplest deadlock

```python
a, b = threading.Lock(), threading.Lock()

def t1() -> None:
    with a:
        with b:
            ...

def t2() -> None:
    with b:
        with a:
            ...
```

Thread 1 takes `a`, thread 2 takes `b`, then each waits forever for the other's lock. It may run fine thousands of times and
hang on the next, depending on timing.

## The four conditions

A deadlock needs **all four** at once:

1. **Mutual exclusion**: a resource can be held by only one thread.
2. **Hold and wait**: a thread holds one resource while waiting for another.
3. **No preemption**: a resource can't be taken away; only its holder releases it.
4. **Circular wait**: a cycle of threads, each waiting for the next one's resource.

Break any one and deadlock is impossible.

## Prevention

- **Global lock order** (breaks circular wait): every thread acquires locks in the same order, for example by account id. In
  the transfer example, both threads lock the lower id first, so no cycle can form. This is the most common fix.
- **Acquire everything at once** (breaks hold and wait): guard the whole group with one coarser lock. (C++'s
  `std::scoped_lock` locks several mutexes at once safely; Python has no equivalent, so sorting the locks is the usual way.)
- **Timeouts and back-off** (a form of preemption): `lock.acquire(timeout=0.1)` returns `False` if it fails; then release
  what you hold, wait a random time and retry.
- **Avoid nested locks**: never call unknown code (callbacks, overridable methods) while holding a lock; it may lock
  something else.

## Livelock and starvation

- **Livelock**: threads keep reacting to each other and never progress, like two people stepping aside in a corridor in the
  same direction forever. Naive "release and retry immediately" can livelock; random back-off fixes it.
- **Starvation**: a thread is ready but never gets the resource because others always win (for example, writers starved by a
  constant stream of readers). Fair queues and priorities fix it.

## The dining philosophers

Five philosophers sit around a table with one fork between each pair. Each needs both neighbouring forks to eat. If every
philosopher picks up the left fork first, all five can hold one fork and wait forever for the right one: a perfect circular
wait.

The ordering fix: number the forks 0 to 4, and every philosopher picks up the **lower-numbered** fork first. The last
philosopher (between forks 4 and 0) now reaches for fork 0 first, breaking the cycle; at least one philosopher can always
eat.

## Detecting deadlock

Draw a **wait-for graph**: a node per thread, an edge from T to U when T waits for a lock U holds. A deadlock is exactly a
**cycle** in that graph. Databases do this continuously; when they find a cycle, they abort one transaction (the victim) and
let the others proceed.

> [!question]- Two transfers lock accounts in the order (from, to). Transfer A→B and B→A run together. Fix?
> Always lock the account with the smaller id first , so both transfers use the same order.

## Key takeaways

- Deadlock needs mutual exclusion, hold and wait, no preemption and circular wait; break one.
- A global lock order is the usual fix: sort the locks you need by a stable key before taking them.
- Timeouts with random back-off avoid deadlock and livelock; fairness avoids starvation.
- Dining philosophers: take the lower-numbered fork first.
- A deadlock is a cycle in the wait-for graph; databases detect it and abort a victim.
