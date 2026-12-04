---
id: hash-maps
version: 1
---

# Hash maps

A hash map stores key → value pairs and finds a key in **$O(1)$ time on average**, however many keys it holds.
That one property turns a huge number of $O(n^2)$ brute-force solutions into $O(n)$ ones, which is why hash maps
appear in so many interview answers. In C++ you get them as `std::unordered_map` and `std::unordered_set`.

## How hashing works

A hash table is an array of **buckets**. To store a key, the table runs it through a _hash function_ that turns it
into a number, then takes that number modulo the bucket count to pick a bucket. Looking a key up repeats the same
calculation and only checks the keys in that one bucket.

Different keys can land in the same bucket; that is a **collision**. The table keeps colliding keys together in the
bucket and compares them one by one. As long as keys are spread evenly, each bucket holds only a few keys, so each
operation does a constant amount of work. When the table gets too full (its _load factor_ passes a threshold), it
allocates more buckets and re-inserts everything. Like `vector::push_back`, that occasional $O(n)$ rehash averages
out to $O(1)$ per insertion.

> [!note] Average, not guaranteed
> If many keys hash to the same bucket, a lookup has to compare against all of them: $O(n)$ in the worst case.
> With the standard hash functions and ordinary data this is rare, so interview answers quote $O(1)$ average and
> mention the $O(n)$ worst case when asked.

## Using std::unordered_map and std::unordered_set

```cpp
std::unordered_map<std::string, int> age;
age["ada"] = 36;                 // insert or overwrite
age.insert({"alan", 41});        // insert only if the key is new
if (age.count("ada")) { /* key exists */ }
auto it = age.find("grace");
if (it != age.end()) std::cout << it->second;
age.erase("alan");

std::unordered_set<int> seen;
seen.insert(5);
bool had = seen.count(5) > 0;    // true
```

Use a **set** when you only need to know whether something is present, and a **map** when each key carries extra
information such as a count or an index.

> [!warning] `operator[]` inserts
> Reading `m[key]` for a key that isn't there inserts it with a default value (0 for `int`). That makes counting
> easy, but it also means a lookup can silently grow the map. To test for a key without inserting it, use
> `count` or `find`.

## Pattern 1: counting

Counting frequencies is one line per element:

```cpp
std::unordered_map<int, int> freq;
for (int x : nums) freq[x]++;
```

Afterwards `freq[x]` tells you how often `x` appeared, and `freq.size()` is the number of distinct values.

## Pattern 2: "have I seen this before?"

Whenever a brute-force solution compares each element with every earlier one, ask whether a set of the earlier
elements would answer the question instead. Checking for a duplicate becomes one pass:

```cpp
bool hasDuplicate(const std::vector<int>& nums) {
    std::unordered_set<int> seen;
    for (int x : nums) {
        if (seen.count(x)) return true;  // O(1) average instead of rescanning
        seen.insert(x);
    }
    return false;
}
```

The order of the two lines inside the loop matters: look up first, then insert, so an element never matches itself.
The same shape works when the thing you look up is _derived_ from the current element, for example a complement
`target - x` or a transformed string.

> [!tip] Trade space for time
> The set costs $O(n)$ extra memory, and in exchange the loop drops from $O(n^2)$ to $O(n)$. That trade is almost
> always worth it in an interview; say it out loud when you make it.

## When std::map is better

`std::map` and `std::set` are balanced binary search trees: every operation is $O(\log n)$, but the keys stay
**sorted**. Choose them when you need ordered iteration, the smallest or largest key, or "the first key that is at
least x" (`lower_bound`) or "greater than x" (`upper_bound`). They also work for key types without a hash function, such as `std::pair<int, int>`, which
`std::unordered_map` doesn't support out of the box.

## Key takeaways

- `unordered_map` / `unordered_set`: insert, find and erase in $O(1)$ on average, $O(n)$ in the worst case.
- Collisions share a bucket; rehashing keeps buckets small, at amortized $O(1)$ cost.
- `m[key]` inserts missing keys; use `count` or `find` to test without inserting.
- Counting and "seen before" lookups turn many $O(n^2)$ scans into $O(n)$, at $O(n)$ extra space.
- Use `std::map` when you need keys in order or ordered queries, at $O(\log n)$ per operation.
