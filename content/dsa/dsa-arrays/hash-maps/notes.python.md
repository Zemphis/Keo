---
id: hash-maps
version: 1
---

# Hash maps

A hash map stores key → value pairs and finds a key in **$O(1)$ time on average**, however many keys it holds.
That one property turns a huge number of $O(n^2)$ brute-force solutions into $O(n)$ ones, which is why hash maps
appear in so many interview answers. In Python they are built in: `dict` and `set`.

## How hashing works

A hash table is an array of **buckets**. To store a key, the table runs it through a _hash function_ that turns it
into a number, then takes that number modulo the bucket count to pick a bucket. Looking a key up repeats the same
calculation and only checks the keys in that one bucket.

Different keys can land in the same bucket; that is a **collision**. The table keeps colliding keys together in the
bucket and compares them one by one. As long as keys are spread evenly, each bucket holds only a few keys, so each
operation does a constant amount of work. When the table gets too full (its _load factor_ passes a threshold), it
allocates more buckets and re-inserts everything. Like `list.append`, that occasional $O(n)$ rehash averages
out to $O(1)$ per insertion.

> [!note] Average, not guaranteed
> If many keys hash to the same bucket, a lookup has to compare against all of them: $O(n)$ in the worst case.
> With the standard hash functions and ordinary data this is rare, so interview answers quote $O(1)$ average and
> mention the $O(n)$ worst case when asked.

## Using dict and set

```python
age = {}
age["ada"] = 36                  # insert or overwrite
age.setdefault("alan", 41)       # insert only if the key is new
if "ada" in age:                 # key exists
    ...
print(age.get("grace"))          # None (or a default you pass) instead of an error
del age["alan"]

seen = set()
seen.add(5)
had = 5 in seen                  # True
```

Use a **set** when you only need to know whether something is present, and a **map** when each key carries extra
information such as a count or an index.

> [!warning] `d[key]` raises for a missing key
> Reading `d[key]` for a key that isn't there raises `KeyError` (unlike C++'s `map[key]`, which inserts a default).
> Test with `key in d`, or read with `d.get(key, default)`. A `collections.defaultdict` creates missing values on
> first access, which is handy for counting and grouping, but then a mere lookup can silently grow it.

## Pattern 1: counting

Counting frequencies is one line per element:

```python
freq = {}
for x in nums:
    freq[x] = freq.get(x, 0) + 1
# or, with the standard library:
from collections import Counter
freq = Counter(nums)
```

Afterwards `freq[x]` tells you how often `x` appeared, and `len(freq)` is the number of distinct values.

## Pattern 2: "have I seen this before?"

Whenever a brute-force solution compares each element with every earlier one, ask whether a set of the earlier
elements would answer the question instead. Checking for a duplicate becomes one pass:

```python
def has_duplicate(nums: list[int]) -> bool:
    seen = set()
    for x in nums:
        if x in seen:  # O(1) average instead of rescanning
            return True
        seen.add(x)
    return False
```

The order of the two lines inside the loop matters: look up first, then insert, so an element never matches itself.
The same shape works when the thing you look up is _derived_ from the current element, for example a complement
`target - x` or a transformed string.

> [!tip] Trade space for time
> The set costs $O(n)$ extra memory, and in exchange the loop drops from $O(n^2)$ to $O(n)$. That trade is almost
> always worth it in an interview; say it out loud when you make it.

## When you need order

A dict remembers **insertion** order, but it can't answer "the smallest key" or "the first key that is at least x"
without scanning. Python has no balanced-tree map built in (C++'s `std::map`). The usual substitutes:

- Sort once when the keys stop changing: `sorted(d)` costs $O(n \log n)$, then iterate in order.
- Keep a sorted list and search it with `bisect.bisect_left` / `bisect_right` ($O(\log n)$ per query, but $O(n)$ per
  insert because of the shift).
- Use a heap (`heapq`) when you only ever need the smallest key.

Keys must be **hashable**: numbers, strings and tuples of them work, lists don't. Use a tuple such as `(row, col)` as
a key, not a list.

## Key takeaways

- `dict` / `set`: insert, lookup and delete in $O(1)$ on average, $O(n)$ in the worst case.
- Collisions share a bucket; rehashing keeps buckets small, at amortized $O(1)$ cost.
- `d[key]` raises `KeyError` for a missing key; use `in`, `get` or `defaultdict`.
- Counting and "seen before" lookups turn many $O(n^2)$ scans into $O(n)$, at $O(n)$ extra space.
- For keys in order, sort them or keep a sorted list with `bisect`; Python has no built-in ordered map.
