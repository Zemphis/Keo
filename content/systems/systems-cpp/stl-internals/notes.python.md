---
id: stl-internals
version: 1
---

# How Python's built-in containers work

Python's containers hide their machinery well, which makes it easy to write `O(n^2)` code by accident: `pop(0)` in a
loop, `x in some_list` inside another loop, `s += ch` building a long string. Knowing what each container is underneath
tells you which operations are cheap.

## list: a dynamic array of references

A `list` stores a contiguous array of **references** to objects, plus spare capacity.

- `a[i]`, `a[i] = x`, `len(a)`: $O(1)$.
- `append(x)` and `pop()` at the end: amortised $O(1)$. When the array is full, CPython allocates a bigger one (growing by
  roughly 1.125×) and moves the references over; the occasional $O(n)$ copy averages out.
- `insert(0, x)`, `pop(0)`, `del a[i]` near the front: $O(n)$, because every later reference shifts.
- `x in a`, `a.index(x)`, `a.remove(x)`: $O(n)$ scans.
- `a.sort()`: $O(n \log n)$ (Timsort, stable, fast on partly sorted data).

## dict and set: hash tables

A `dict` is an **open-addressing** hash table: the key's hash picks a slot in an index array, and collisions probe
other slots. Entries live in a separate compact array in insertion order, which is why dicts **remember insertion order**
(guaranteed since 3.7). A `set` is the same idea without values (and without the order guarantee).

- Lookup, insert and delete: $O(1)$ on average.
- When the table gets about two-thirds full, it is **resized** into a larger table and every entry is re-inserted: an
  $O(n)$ step, amortised away.
- Lookups get slow when many keys **collide** (a bad `__hash__`, such as one that returns a constant), degrading towards
  $O(n)$. Equal keys must have equal hashes, and keys must not change while stored.
- Changing a dict's size while iterating over it raises `RuntimeError`; iterate over `list(d)` if you need to delete.

## deque: a linked list of blocks

`collections.deque` is a doubly linked list of fixed-size blocks (64 items each in CPython). Appending and popping at
**either end** is $O(1)$, which makes it the right queue for BFS. Indexing into the middle is $O(n)$.

## heapq: a heap on a plain list

`heapq` isn't a container class; it's functions that keep a regular `list` in **heap order** (`a[k] <= a[2k+1]` and
`a[2k+2]`). `heappush` and `heappop` are $O(\log n)$, `heapify` is $O(n)$, and `a[0]` is the minimum. It is a min-heap
only; negate keys (or use tuples) for other orders.

## str: immutable text

Strings can't change, so `s += "x"` builds a new string each time. In a loop that can be $O(n^2)$ overall (CPython
sometimes optimises it in place, but don't rely on that); collect pieces in a list and `"".join(parts)` once.
Immutability makes strings hashable and safe to share, and CPython **interns** some (identifier-like strings, short
literals), storing one copy; that's why `is` sometimes appears to work on strings. Use `==`.

## Choosing a container

| Need                               | Use                               | Key costs                       |
| ---------------------------------- | --------------------------------- | ------------------------------- |
| Ordered items, index access, stack | `list`                            | append/pop end O(1), front O(n) |
| Queue (FIFO) or both ends          | `collections.deque`               | both ends O(1)                  |
| Membership tests, unique items     | `set`                             | in/add/remove O(1) average      |
| Key to value                       | `dict` (`defaultdict`, `Counter`) | get/set O(1) average            |
| Repeated min (or max)              | `heapq` on a list                 | push/pop O(log n)               |
| Sorted order with inserts          | sorted list + `bisect`            | search O(log n), insert O(n)    |

Python has no built-in balanced tree (no `std::map`); the sorted-list-plus-`bisect` trick or a heap usually suffices.

> [!question]- A BFS uses `queue = []`, `queue.append(x)` and `queue.pop(0)`. What's the problem?
> pop(0) shifts every remaining element, so each dequeue is O(n) and the BFS can become O(V²). Use collections.deque and
> popleft().

## Key takeaways

- list: dynamic array of references; end operations amortised O(1), front operations and searches O(n).
- dict/set: open-addressing hash tables, O(1) average, resized as they fill; dicts keep insertion order.
- deque: blocks in a linked list, O(1) at both ends; use it for queues.
- heapq: functions keeping a list as a min-heap, O(log n) push/pop.
- str is immutable: build with `"".join`, compare with `==`.
