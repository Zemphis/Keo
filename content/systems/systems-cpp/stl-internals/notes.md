---
id: stl-internals
version: 1
---

# How the STL containers work

Choosing a container well depends on what it is underneath: how its elements sit in memory, what each operation costs, and which
operations **invalidate** iterators, pointers and references you're holding. This lesson opens up each standard container.

## vector: a contiguous, growing array

- Elements are contiguous in one heap block, so indexing is $O(1)$ and iteration is cache-friendly.
- It tracks **size** (elements in use) and **capacity** (allocated slots). When `push_back` exceeds the capacity, it allocates a larger
  block (typically 1.5× or 2× the old capacity), moves the elements over and frees the old block. Growing geometrically makes
  `push_back` **amortised** $O(1)$.
- **Invalidation**: reallocation invalidates **every** iterator, pointer and reference to elements. Inserting or erasing in the middle
  invalidates those at or after that position.
- `reserve(n)` allocates up front when you know the final size, avoiding repeated reallocations.

## deque: blocks of elements

A `deque` stores elements in fixed-size **blocks** plus a small index of block pointers. Adding at either end fills or adds a block,
so `push_front` and `push_back` are $O(1)$ and existing elements never move. Indexing is $O(1)$ (find the block, then the slot) but
slower than a vector's. Inserting at the ends invalidates iterators but **not** references to existing elements.

## list: doubly linked nodes

Each element is its own heap node with `prev` and `next` pointers.

- Insert or erase anywhere, given an iterator: $O(1)$, and **no other iterators are invalidated**.
- `splice` moves nodes between lists without copying.
- But: no indexing, poor cache locality (every step may miss the cache), and two pointers of overhead per element. In practice a
  vector usually wins unless you rely on stable iterators or splicing.

## map and set: red-black trees

`std::map` and `std::set` are **balanced binary search trees** (red-black trees), one node per element.

- Lookup, insert and erase: $O(\log n)$.
- Iteration visits keys in **sorted order**; `lower_bound` and `upper_bound` find neighbours of a key.
- Iterators stay valid until their own element is erased.

## unordered_map and unordered_set: hash tables

Typically an array of **buckets**, each holding a chain of nodes.

- Average $O(1)$ lookup, insert and erase; worst case $O(n)$ when many keys collide.
- When the **load factor** (elements ÷ buckets) exceeds the maximum (1.0 by default), the table **rehashes**: allocates more buckets
  and redistributes every element. Rehashing invalidates **iterators** but not pointers or references to elements (the nodes don't
  move).
- Iteration order is unspecified and can change after a rehash.
- `reserve(n)` sizes the buckets up front.

## priority_queue: a heap on a vector

`std::priority_queue` is a **binary heap** stored in a vector (by default a max-heap): `top` is $O(1)$, `push` and `pop` are
$O(\log n)$. It has no iterators and no way to update or erase an arbitrary element.

## string: small string optimisation

`std::string` is like a `vector<char>` with a null terminator, plus **SSO**: short strings (around 15 to 22 characters, depending on
the library) are stored **inside** the string object itself, with no heap allocation. Creating and copying short strings is therefore
cheap; long strings allocate like vectors.

## Summary table

| Container           | Underneath          | Access       | Insert / erase                    | Invalidated by                                            |
| ------------------- | ------------------- | ------------ | --------------------------------- | --------------------------------------------------------- |
| vector              | Contiguous array    | O(1) index   | End: amortised O(1); middle: O(n) | Reallocation: all; insert/erase: at or after the position |
| deque               | Blocks + index      | O(1) index   | Ends: O(1); middle: O(n)          | Insert at ends: iterators only; middle: all               |
| list                | Doubly linked nodes | O(n)         | O(1) with an iterator             | Only the erased element                                   |
| map / set           | Red-black tree      | O(log n)     | O(log n)                          | Only the erased element                                   |
| unordered_map / set | Buckets of nodes    | Average O(1) | Average O(1)                      | Rehash: iterators; erase: that element                    |
| priority_queue      | Heap in a vector    | top O(1)     | O(log n)                          | No iterators                                              |

> [!question]- You hold a pointer to v[0] and call v.push_back(x). When is the pointer still valid?
> Only if the size was below the capacity, so no reallocation happened; otherwise it dangles.

## Key takeaways

- vector: contiguous, amortised O(1) push_back by geometric growth; reallocation invalidates everything; reserve when you can.
- deque: blocks, O(1) at both ends, references to existing elements survive end insertions.
- list: stable iterators and O(1) splicing, but poor locality.
- map/set: red-black trees, O(log n), sorted iteration. unordered: buckets, average O(1), rehashing invalidates iterators.
- priority_queue is a heap in a vector; string stores short contents inline (SSO).
