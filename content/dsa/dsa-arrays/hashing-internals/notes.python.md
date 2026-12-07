---
id: hashing-internals
version: 1
---

# How hash tables work

You already use `dict` and `set` as $O(1)$-on-average black boxes. Knowing what happens inside
explains the "on average", tells you when the worst case can bite, and covers a favourite interview question:
"how would you implement a hash map?"

## From key to bucket

A hash table is an array of $m$ **buckets**. To place a key it:

1. computes a **hash**: an integer derived from the key, `h = hash(key)`;
2. maps it to a bucket index, usually `h % m`;
3. stores the key (and its value) in that bucket.

A lookup repeats steps 1 and 2, then searches only that bucket. If buckets stay small, each operation is a hash plus
a few comparisons: $O(1)$.

A good hash function is:

- **deterministic**: the same key always gets the same hash, or lookups would miss;
- **uniform**: keys spread evenly over the buckets, even when the keys themselves are similar ("user1", "user2");
- **fast**: it runs on every operation. Hashing a string reads all its characters, so it costs $O(L)$ for length
  $L$; "$O(1)$" for string keys quietly assumes short keys.

## Collisions

Two different keys can land in the same bucket: a **collision**. With more keys than buckets collisions are
guaranteed, so every hash table needs a strategy.

**Separate chaining.** Each bucket holds a small list of entries. A lookup walks the list in its bucket, comparing
keys with `==`. This is how Java's `HashMap` and C++'s `std::unordered_map` work.

**Open addressing.** All entries live directly in the array. On a collision you probe other slots in a fixed order;
with **linear probing** you try `i + 1`, `i + 2`, … (wrapping around) until you find a free slot. Lookups follow the
same path until they find the key or an empty slot. Deleting needs care: emptying a slot could cut a probe path in
two, so deleted slots are marked with a **tombstone** that lookups skip over but inserts may reuse. CPython's `dict`
and `set` use open addressing (with a probe sequence that mixes in more bits of the hash than plain `i + 1`). A
`dict` also keeps its entries in a separate compact array in insertion order, which is why iterating a dict follows
the order keys were added.

|                 | Separate chaining    | Open addressing (linear probing) |
| --------------- | -------------------- | -------------------------------- |
| Storage         | array of lists       | one flat array                   |
| Cache behaviour | pointer chasing      | contiguous, cache-friendly       |
| Load factor     | can exceed 1         | must stay below 1                |
| Deletion        | remove from the list | tombstones                       |

> [!example] Clustering
> With 7 slots and linear probing, inserting 10, 3, 17 and 24 (all equal to 3 mod 7) fills slots 3, 4, 5 and 6.
> Runs of filled slots like this are called _clusters_, and they make later probes longer.

## Load factor and rehashing

The **load factor** is $\alpha = n / m$: entries per bucket. Expected chain length (or probe length) grows with
$\alpha$, so tables keep it bounded. When $\alpha$ passes a threshold (about 2/3 for CPython's `dict`, which as an
open-addressing table must stay well below 1), the table allocates more slots, roughly doubling, and **rehashes**:
every key goes into its new slot.

A rehash costs $O(n)$, but because the bucket count grows geometrically, the argument from `list.append`
applies: $n$ inserts cost $O(n)$ in total, so $O(1)$ amortized.

## The worst case

If many keys collide, one bucket holds most of them and operations degrade to $O(n)$. Ordinary data rarely does this
with a decent hash, but an attacker who knows your hash function can choose keys that all collide. Defences include
randomised (seeded) hash functions, which Python uses for `str` and `bytes` (the seed changes every run unless
`PYTHONHASHSEED` is set), or a balanced tree ($O(\log n)$ guaranteed) where a worst-case bound matters.

## Hashing your own types

Python hashes the immutable built-ins (numbers, strings, tuples of hashable items, `frozenset`). Mutable containers
(`list`, `dict`, `set`) are unhashable, because a key that changed would be lost in the wrong slot. Two common
fixes:

```python
from dataclasses import dataclass

# 1. Tuples are hashable: use (row, col) directly as a key.
visited = set()
visited.add((row, col))


# 2. Your own class: define __eq__ and __hash__ together (from the same fields)...
class Cell:
    def __init__(self, row: int, col: int):
        self.row, self.col = row, col

    def __eq__(self, other):
        return (self.row, self.col) == (other.row, other.col)

    def __hash__(self):
        return hash((self.row, self.col))


# ...or let a frozen dataclass generate both.
@dataclass(frozen=True)
class Point:
    row: int
    col: int
```

The rule: objects that compare equal must have equal hashes. A class that defines `__eq__` but not `__hash__` becomes
unhashable, and a class with neither hashes by identity, so two "equal" objects would be different keys.

> [!warning] Don't depend on iteration order
> A `dict` iterates in insertion order, which is guaranteed. A `set` iterates in an order that depends on hashes and
> table size, and for strings it can change from run to run because of hash randomisation. If your output must be in
> a particular order, sort it.

## Key takeaways

- A hash maps a key to a bucket (`hash(key) % m`); a lookup searches only that bucket.
- Collisions are handled by chaining (lists per bucket) or open addressing (probing, tombstones on delete), which is
  what CPython's `dict` and `set` use.
- Keeping the load factor bounded by rehashing into more buckets keeps operations $O(1)$ on average, amortized.
- Many colliding keys make operations $O(n)$; adversarial inputs can force this.
- Use tuples as composite keys; give your classes matching `__eq__` and `__hash__` (or a frozen dataclass); never rely
  on `set` order.
