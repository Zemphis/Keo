---
id: raii-and-smart-pointers
version: 1
---

# Reference counting and garbage collection

Python frees memory for you, but knowing **when** it does explains why files must be closed explicitly, why `del`
doesn't destroy objects, and why `with` statements are everywhere. This is Python's answer to C++'s RAII and smart
pointers.

## Reference counts

Every CPython object carries a **reference count**: how many references (names, list slots, attributes) point at it.
Binding a name increases it; rebinding the name, leaving a function, or removing the object from a container decreases
it. When the count reaches **zero**, the object is freed immediately.

```python
class Noisy:
    def __init__(self, name: str) -> None:
        self.name = name
    def __del__(self) -> None:
        print("freed", self.name)

a = Noisy("x")
b = a            # count 2
del a            # count 1: del removes the name, not the object
b = None         # count 0: "freed x" prints now
```

`del a` deletes the **name** `a`. The object survives as long as anything else refers to it.

## Cycles and the garbage collector

Reference counting alone can't free a **cycle**: two objects that point at each other keep each other's count above
zero even when nothing else can reach them.

```python
class Node:
    def __init__(self) -> None:
        self.other = None

p, q = Node(), Node()
p.other, q.other = q, p      # a cycle
del p, q                     # both counts are still 1
```

CPython's **cycle collector** (the `gc` module) runs from time to time, finds groups of objects reachable only from
each other, and frees them. So cycles are reclaimed, just not immediately. (C++'s `shared_ptr` has no collector, which
is why it needs `weak_ptr`.)

## Weak references

A **weak reference** (`weakref.ref(obj)`) points at an object without increasing its count. Calling it returns the
object, or `None` once the object is gone. Caches (`weakref.WeakValueDictionary`) and parent pointers in trees use them
so they don't keep objects alive on their own.

## Deterministic cleanup: `with`

Memory comes back on its own, but **other resources** (open files, sockets, locks, database transactions) should be
released at a known moment, not whenever the last reference disappears. Python ties that to a block:

```python
with open("data.txt") as f:          # __enter__ opens
    first = f.readline()
# __exit__ has closed the file here, even if the block raised an exception
```

Any class can do this by defining `__enter__` and `__exit__`, or more simply with a generator:

```python
import time
from contextlib import contextmanager

@contextmanager
def timer(label: str):
    start = time.perf_counter()
    try:
        yield                        # the with-block runs here
    finally:
        print(label, time.perf_counter() - start)
```

This is the same idea as C++ RAII (a resource's lifetime tied to a scope), made explicit with a keyword.

## Don't rely on `__del__`

`__del__` runs when the object is freed, which may be later than you think (an extra reference somewhere, a cycle
waiting for the collector) or, at interpreter shutdown, not at all. Exceptions inside it are ignored. Use `with` (or an
explicit `close()`) for cleanup that matters; leave `__del__` for rare last-resort logging.

## The cost

Reference counting touches a counter on almost every assignment, which is part of why CPython is slower than C++, and
it was one reason for the GIL. In exchange, most objects are freed the moment they become unused, without long garbage
collection pauses.

> [!question]- `f = open("log.txt", "w"); f.write("hi")` and the program carries on for an hour. Is "hi" on disk?
> Not necessarily: it may sit in the file's buffer until the file is closed or flushed. Use `with open(...)` so the file is
> closed (and flushed) at the end of the block.

## Key takeaways

- CPython frees an object as soon as its reference count reaches zero; `del` removes a name, not an object.
- Cycles are freed later by the cycle collector; weak references don't keep objects alive.
- Release files, locks and connections with `with` (context managers), Python's RAII.
- `__del__` is unreliable for cleanup; prefer `with` or an explicit `close()`.
