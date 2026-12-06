---
id: locks-and-synchronization
version: 1
---

# Locks and synchronization

Once you've found the critical sections, you need tools that let threads take turns safely and wait for each other
efficiently. This lesson covers mutexes, condition variables, semaphores and read-write locks, and what locking costs.

## Mutexes and RAII guards

A **mutex** (mutual exclusion) lets only one thread at a time hold it. Others that try to lock it block until it's released.

```cpp
#include <mutex>

std::mutex m;
int count = 0;

void add() {
    std::lock_guard<std::mutex> lock(m);   // locks here
    count++;
}                                           // unlocks here, on every path out
```

Never call `m.lock()` and `m.unlock()` by hand: an early `return` or an error path would leave the mutex locked forever.
`std::lock_guard` unlocks in its destructor (RAII). `std::unique_lock` does the same but can also unlock early, relock, and
be handed to a condition variable.

Every access to the shared data, **reads included**, must hold the same mutex. A reader without the lock can see a
half-updated object.

## Condition variables

A thread often needs to wait until some **condition** holds ("the queue isn't empty"). Spinning in a loop wastes a core;
sleeping for a while is slow and imprecise. A **condition variable** lets a thread sleep until another thread signals that
the condition may have changed.

```cpp
std::mutex m;
std::condition_variable cv;
std::queue<int> q;

void produce(int x) {
    { std::lock_guard<std::mutex> lock(m); q.push(x); }
    cv.notify_one();
}

int consume() {
    std::unique_lock<std::mutex> lock(m);
    cv.wait(lock, [] { return !q.empty(); });   // releases m while sleeping, relocks on wake
    int x = q.front(); q.pop();
    return x;
}
```

Always wait with a **condition** (the lambda, or a `while` loop around `wait`): threads can wake **spuriously** without a
notify, and another consumer may have taken the item between the notify and the wake-up.

## Semaphores

A **semaphore** holds a count. `acquire` decrements it, blocking while it's 0; `release` increments it. A counting semaphore
limits how many threads use a resource at once (say, at most 10 database connections). C++20 has
`std::counting_semaphore`. A mutex is like a semaphore of 1 that must be released by the thread that acquired it.

## Read-write locks

When reads vastly outnumber writes, a **read-write lock** (`std::shared_mutex`) lets many readers hold it together while a
writer gets exclusive access: `std::shared_lock` for readers, `std::unique_lock` for writers. It pays off only when the read
sections are long enough to outweigh its extra bookkeeping; for tiny sections a plain mutex is often faster.

## The costs of locking

- **Contention**: when many threads want the same lock, they queue and the code runs serially, no matter how many cores exist.
- **Granularity**: one big lock is simple but serialises everything; many fine-grained locks (one per bucket or per account)
  allow parallelism but are harder to get right and invite deadlock.
- **Holding time**: never do slow work (I/O, network calls) while holding a lock. Copy what you need, release, then work.

> [!question]- Why must cv.wait be given a predicate or wrapped in a loop?
> Spurious wakeups happen, and another thread may consume the condition first, so the condition must be rechecked after
> every wake.

## Key takeaways

- A mutex admits one thread at a time; lock it with lock_guard or unique_lock so it's always released.
- All accesses to shared data, reads too, must hold the same mutex.
- Condition variables let threads sleep until signalled; always recheck the condition after waking.
- Semaphores limit concurrent access to N; shared_mutex lets readers share and writers exclude.
- Contention serialises threads; keep critical sections short and choose lock granularity deliberately.
