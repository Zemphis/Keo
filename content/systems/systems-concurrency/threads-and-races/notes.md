---
id: threads-and-races
version: 1
---

# Threads and race conditions

Threads let a program do several things at once, but because they share memory, they can also corrupt each other's work in
ways that appear once in a million runs. Recognising a race condition, and explaining why a line as innocent as `count++` is
one, is a staple interview question.

## Starting threads

```cpp
#include <thread>

void work(int id) { /* ... */ }

int main() {
    std::thread a(work, 1);   // starts running work(1) right away
    std::thread b(work, 2);
    a.join();                 // wait for a to finish
    b.join();
}
```

Every `std::thread` must be joined (waited for) or detached before it is destroyed; otherwise the program terminates.
C++20's `std::jthread` joins automatically in its destructor.

## Concurrency vs parallelism

- **Concurrency**: several tasks are in progress at overlapping times; they may take turns on a single core.
- **Parallelism**: several tasks literally execute at the same instant on different cores.

Concurrency is about structure (dealing with many things); parallelism is about execution (doing many things at once). A
single-core machine can be concurrent but not parallel, and races can happen on both.

## A data race on a counter

```cpp
int count = 0;
void addMany() { for (int i = 0; i < 1000000; i++) count++; }
// two threads run addMany(); the final count is often well below 2000000
```

`count++` is three steps: **read** the value, **add** one, **write** it back. Interleaved across two threads:

| Thread A  | Thread B  | count |
| --------- | --------- | ----- |
| reads 41  |           | 41    |
|           | reads 41  | 41    |
| writes 42 |           | 42    |
|           | writes 42 | 42    |

Two increments happened; the counter rose by one. That's a **lost update**.

Formally, a **data race** is two threads accessing the same memory at the same time, at least one writing, without
synchronisation. In C++ a data race is **undefined behaviour**: the compiler may cache values in registers or reorder
operations, so the results can be stranger than lost updates.

A **race condition** is the broader bug: the result depends on the timing of threads. Even with no data race, "check then act"
code is racy: `if (!map.contains(k)) map[k] = make()` can run `make()` twice if two threads check before either inserts.

## Critical sections

A **critical section** is code that must not run in two threads at once because it touches shared state. The fixes:

- protect it with a **mutex** (next lesson);
- use **atomic** operations for simple shared values;
- avoid sharing: give each thread its own data and combine results at the end.

## std::atomic

```cpp
#include <atomic>
std::atomic<int> count{0};
void addMany() { for (int i = 0; i < 1000000; i++) count++; }   // always ends at 2000000
```

`std::atomic` makes the read-add-write a single indivisible step (and prevents harmful reordering). It's ideal for counters
and flags, but it doesn't make a **sequence** of operations atomic: two separate atomic operations can still interleave.

## Why races are hard to find

They depend on timing, so they appear rarely, vanish under a debugger, and differ between machines. Tools help: thread
sanitizers instrument memory accesses and report races as they happen. In an interview, reason from the code: find shared
data, find writes, ask what guards them.

> [!question]- Is reading a shared int from two threads, with no writes, a data race?
> No. A data race needs at least one write; concurrent reads of unchanging data are safe.

## Key takeaways

- Threads share memory; std::thread runs a function concurrently and must be joined or detached.
- Concurrency is overlapping progress; parallelism is simultaneous execution.
- count++ is read, add, write; interleavings lose updates. A data race is undefined behaviour in C++.
- Protect critical sections with mutexes, use std::atomic for single values, or avoid sharing.
- Check-then-act sequences are racy even when each step is safe.
