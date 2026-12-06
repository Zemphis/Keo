---
id: hashing-internals
version: 1
---

# How hash tables work

You already use `unordered_map` and `unordered_set` as $O(1)$-on-average black boxes. Knowing what happens inside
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
keys with `==`. This is how `std::unordered_map` works, which is also why its elements stay at the same address when
the table grows.

**Open addressing.** All entries live directly in the array. On a collision you probe other slots in a fixed order;
with **linear probing** you try `i + 1`, `i + 2`, … (wrapping around) until you find a free slot. Lookups follow the
same path until they find the key or an empty slot. Deleting needs care: emptying a slot could cut a probe path in
two, so deleted slots are marked with a **tombstone** that lookups skip over but inserts may reuse.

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
$\alpha$, so tables keep it bounded. When $\alpha$ passes a threshold (`max_load_factor()`, 1.0 by default for
`unordered_map`), the table allocates more buckets, roughly doubling, and **rehashes**: every key goes into its new
bucket.

A rehash costs $O(n)$, but because the bucket count grows geometrically, the argument from `vector::push_back`
applies: $n$ inserts cost $O(n)$ in total, so $O(1)$ amortized. If you know the size in advance, `reserve(n)` sizes
the table once.

## The worst case

If many keys collide, one bucket holds most of them and operations degrade to $O(n)$. Ordinary data rarely does this
with a decent hash, but an attacker who knows your hash function can choose keys that all collide. Defences include
randomised (seeded) hash functions, or a balanced tree (`std::map`, $O(\log n)$ guaranteed) where a worst-case bound
matters.

## Hashing your own types

The standard library hashes built-in types and `std::string`, but not `std::pair` or your structs. Two common
fixes:

```cpp
// 1. Pack two ints into one 64-bit key.
long long key = ((long long)row << 32) | (unsigned int)col;
std::unordered_set<long long> visited;

// 2. Write a hash functor.
struct PairHash {
    size_t operator()(const std::pair<int, int>& p) const {
        return std::hash<long long>()(((long long)p.first << 32) ^ (unsigned int)p.second);
    }
};
std::unordered_map<std::pair<int, int>, int, PairHash> dist;
```

Or use `std::map<std::pair<int, int>, int>`, which only needs `<` and works out of the box at $O(\log n)$.

> [!warning] Don't depend on iteration order
> The order in which an `unordered_map` iterates its elements depends on hashes and bucket counts, and changes after
> a rehash or on another compiler. If your output must be in a particular order, sort it, or use `std::map`.

## Key takeaways

- A hash maps a key to a bucket (`hash(key) % m`); a lookup searches only that bucket.
- Collisions are handled by chaining (lists per bucket, what `unordered_map` does) or open addressing (probing,
  tombstones on delete).
- Keeping the load factor bounded by rehashing into more buckets keeps operations $O(1)$ on average, amortized.
- Many colliding keys make operations $O(n)$; adversarial inputs can force this.
- Hash pairs by packing them into a `long long` or writing a hash functor; never rely on `unordered_map` order.
