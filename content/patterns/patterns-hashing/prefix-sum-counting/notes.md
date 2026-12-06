---
id: prefix-sum-counting
version: 1
---

# Prefix sums with a hash map

Prefix sums turn "sum of a subarray" into "difference of two prefix values". Storing earlier prefix values in a hash map
then answers subarray questions in one pass: a subarray has the property exactly when its two endpoint states match in
some way. This lesson generalises "prefix **sum**" to "prefix **state**", which covers modular sums and balance counters.

## The general idea

Walk the array, maintaining a running **state** that summarises the prefix so far. If a subarray `(i, j]` has the desired
property exactly when `state[i]` and `state[j]` are **equal** (or differ by a fixed amount), then:

- to **count** such subarrays, keep a map `state → number of times seen` and add the count of the matching state at each
  `j`;
- to find the **longest** one, keep a map `state → first index where it occurred` and compare `j - first[state]`.

Seed the map with the empty prefix (state at index 0), or subarrays starting at the very beginning are missed.

## Modular sums

A subarray's sum is divisible by `k` exactly when its two prefix sums have the **same remainder mod k**. So the state is
`prefix % k`. In C++, `%` of a negative number is negative or zero, so normalise:

```cpp
int r = ((prefix % k) + k) % k;   // always in [0, k)
```

## Balance counters

"Equal numbers of 0s and 1s" becomes a sum if you map 0 to −1 and 1 to +1: balanced stretches have sum 0, so equal prefix
balances mark them.

With **more than two** categories, one number isn't enough. For three letters `a`, `b`, `c`, a stretch is balanced when the
counts of each rise by the same amount, which means the **differences** `cntA − cntB` and `cntB − cntC` are unchanged
across it. The state is that pair of differences:

```cpp
std::map<std::pair<int, int>, int> first;   // (cntA - cntB, cntB - cntC) -> first prefix index
first[{0, 0}] = 0;                           // the empty prefix
int a = 0, b = 0, c = 0, best = 0;
for (int j = 1; j <= (int)s.size(); j++) {
    char ch = s[j - 1];
    if (ch == 'a') a++; else if (ch == 'b') b++; else c++;
    std::pair<int, int> key = {a - b, b - c};
    auto it = first.find(key);
    if (it != first.end()) best = std::max(best, j - it->second);   // stretch (first, j] is balanced
    else first[key] = j;                                            // keep only the FIRST index
}
```

For the longest stretch, store only the **first** occurrence of each state; later occurrences would give shorter
stretches. (A pair can also be packed into one `long long` key for an `unordered_map`.)

## Choosing what to store

| Question            | Map value                 | Update                    |
| ------------------- | ------------------------- | ------------------------- |
| How many subarrays? | count of each state       | add count, then increment |
| Longest subarray    | first index of each state | only insert if absent     |
| Shortest subarray   | last index of each state  | always overwrite          |

> [!question]- Why does storing the first index give the longest stretch?
> For a fixed end `j`, the stretch `(i, j]` is longest when `i` is as small as possible, which is the first index where the
> same state appeared.

## Key takeaways

- A subarray `(i, j]` has the property exactly when prefix states at `i` and `j` match.
- Count with a map of state counts; find the longest with a map of first indices; seed the empty prefix.
- Modular sums: state is `prefix mod k`, normalised to be non-negative.
- Balance: ±1 mapping for two categories; a tuple of count differences for more.
- $O(n)$ average time with a hash map ($O(n \log n)$ with `std::map`).
