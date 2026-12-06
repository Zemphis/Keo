---
id: increasing-subsequences
version: 1
---

# Longest increasing subsequence

The **longest increasing subsequence** (LIS) of a sequence is the longest set of elements, in their original order, whose
values strictly increase. It shows up directly ("longest run of improving scores, not necessarily consecutive") and in
disguise: nesting boxes, stacking items, chains of pairs. There's a simple $O(n^2)$ DP and a clever $O(n \log n)$ method.

## The O(n^2) DP

Let `len[i]` be the length of the longest increasing subsequence **ending at** index `i`. It extends the best subsequence
ending at some earlier, smaller element:

$$\text{len}[i] = 1 + \max_{j < i,\ a_j < a_i} \text{len}[j] \quad (\text{or } 1 \text{ if none}).$$

The answer is $\max_i \text{len}[i]$. Two nested loops: $O(n^2)$, fine for a few thousand elements.

## The O(n log n) method: smallest tails

Keep an array `tails`, where `tails[k]` is the **smallest possible last value** of an increasing subsequence of length `k + 1`
seen so far. For each new value `x`:

- find the first tail `>= x` (with `lower_bound`);
- replace it with `x` (a subsequence of that length can now end lower), or append `x` if all tails are smaller (a longer
  subsequence exists).

```cpp
int lis(const std::vector<int>& a) {
    std::vector<int> tails;
    for (int x : a) {
        auto it = std::lower_bound(tails.begin(), tails.end(), x);   // first tail >= x
        if (it == tails.end()) tails.push_back(x);
        else *it = x;
    }
    return tails.size();
}
```

`tails` stays sorted, so each step is a binary search: $O(n \log n)$. Its **length** is the LIS length (its contents are not
necessarily an actual subsequence). For **non-decreasing** subsequences (equal values allowed), use `upper_bound` instead.

## Two dimensions: nesting and chains

"Box A fits in box B when both dimensions are strictly smaller; longest chain of nested boxes" is LIS in disguise. Sort by
the first dimension, then find the LIS on the second. The catch is **ties in the first dimension**: two boxes of equal width
can't nest, but if they're sorted by increasing height, LIS would chain them. Sort equal widths by **decreasing** height, so
they can never form an increasing pair:

```cpp
std::sort(boxes.begin(), boxes.end(), [](auto& p, auto& q) {
    return p[0] != q[0] ? p[0] < q[0] : p[1] > q[1];
});
// then strict LIS on the second coordinates
```

If boxes may be **rotated**, first put each one's dimensions in a canonical order (smaller first): if one box fits inside
another in some orientation, it also fits with both sorted that way.

> [!question]- What is the LIS of [3, 1, 4, 1, 5, 9, 2, 6]?
> 4, for example 1, 4, 5, 9 or 3, 4, 5, 6.

## Key takeaways

- O(n²): `len[i] = 1 + max len[j]` over earlier smaller values.
- O(n log n): keep the smallest tail for each length; `lower_bound` and replace or append. The tails' length is the answer.
- Strictly increasing uses `lower_bound`; non-decreasing uses `upper_bound`.
- 2-D chains: sort by the first key, ties by the second key **descending**, then LIS on the second.
- Rotatable pairs: normalise each to (smaller, larger) first.
