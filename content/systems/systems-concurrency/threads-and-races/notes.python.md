---
id: threads-and-races
version: 1
---

# Threads and race conditions

Threads let a program do several things at once, but because they share memory, they can also corrupt each other's work in
ways that appear once in a million runs. Recognising a race condition, and explaining why a line as innocent as
`count += 1` is one, is a staple interview question.

## Starting threads

```python
import threading

def work(id: int) -> None:
    ...

a = threading.Thread(target=work, args=(1,))
b = threading.Thread(target=work, args=(2,))
a.start()                 # starts running work(1)
b.start()
a.join()                  # wait for a to finish
b.join()
```

`start()` launches the thread and `join()` waits for it. A program doesn't exit while non-daemon threads are still
running; a thread created with `daemon=True` is killed abruptly when the main thread ends, so join anything whose work
must finish.

## Concurrency vs parallelism

- **Concurrency**: several tasks are in progress at overlapping times; they may take turns on a single core.
- **Parallelism**: several tasks literally execute at the same instant on different cores.

Concurrency is about structure (dealing with many things); parallelism is about execution (doing many things at once). A
single-core machine can be concurrent but not parallel, and races can happen on both.

In standard CPython, the **global interpreter lock** (GIL) lets only one thread run Python bytecode at a time. Threads
still give concurrency (one waits on the network while another runs), but CPU-heavy Python code doesn't run in parallel.
For CPU parallelism use processes (`multiprocessing`, `concurrent.futures.ProcessPoolExecutor`). Free-threaded builds of
Python 3.13+ drop the GIL, which makes everything below matter even more.

## A race on a counter

```python
count = 0

def add_many() -> None:
    global count
    for _ in range(1_000_000):
        count += 1
# two threads run add_many(); the final count can end up below 2000000
```

`count += 1` is three steps: **read** the value, **add** one, **write** it back. They are separate bytecode instructions,
and the interpreter can switch threads between any two of them. The GIL doesn't help: it protects the interpreter's own
data structures, not your sequence of steps. Interleaved across two threads:

| Thread A  | Thread B  | count |
| --------- | --------- | ----- |
| reads 41  |           | 41    |
|           | reads 41  | 41    |
| writes 42 |           | 42    |
|           | writes 42 | 42    |

Two increments happened; the counter rose by one. That's a **lost update**.

Formally, a **data race** is two threads accessing the same memory at the same time, at least one writing, without
synchronisation. In C++ that is undefined behaviour; in Python it isn't, but you still get lost updates and objects
seen half-updated.

A **race condition** is the broader bug: the result depends on the timing of threads. Even with every single operation
safe, "check then act" code is racy: `if k not in cache: cache[k] = make()` can run `make()` twice if two threads check
before either inserts.

## Critical sections

A **critical section** is code that must not run in two threads at once because it touches shared state. The fixes:

- protect it with a **lock** (next lesson);
- hand data between threads through a thread-safe **`queue.Queue`** instead of sharing it;
- avoid sharing: give each thread its own data and combine results at the end.

## What is atomic in Python?

Python has no `atomic<int>`. Some single operations on built-in types happen to be atomic in CPython because they run as
one C call: `lst.append(x)`, `d[k] = v`, `x = d.get(k)`, `q.put(x)` on a `queue.Queue`. That makes a list or dict safe
from corruption, but it doesn't make a **sequence** of operations atomic, and `+=` on a shared number is not one
operation. When in doubt, take a lock; it costs microseconds.

## Why races are hard to find

They depend on timing, so they appear rarely, vanish under a debugger, and differ between machines and Python versions.
In an interview, reason from the code: find shared data, find writes, ask what guards them.

> [!question]- Is reading a shared int from two threads, with no writes, a race?
> No. A race needs at least one write; concurrent reads of unchanging data are safe.

## Key takeaways

- Threads share memory; `threading.Thread` runs a function concurrently; `start()` it, then `join()` it.
- Concurrency is overlapping progress; parallelism is simultaneous execution. The GIL limits CPython threads to
  concurrency for CPU-bound code; use processes for parallelism.
- `count += 1` is read, add, write; interleavings lose updates, GIL or not.
- Protect critical sections with locks, pass data through `queue.Queue`, or avoid sharing.
- Check-then-act sequences are racy even when each step is safe.
