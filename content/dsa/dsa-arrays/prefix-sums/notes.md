---
id: prefix-sums
version: 1
---

# Prefix sums

Many array questions ask about the sum of a contiguous range. Adding up each range from scratch costs $O(n)$ per
query, and $O(n^2)$ or worse when you look at every range. A **prefix-sum array** does one $O(n)$ pass up front and
then answers any range sum in $O(1)$. Combined with a hash map, it also counts subarrays with a given sum in a single
pass, even when the array has negative numbers.

## Building the array

Define `prefix[i]` as the sum of the first `i` elements. Use one extra slot so that `prefix[0] = 0`:

```cpp
std::vector<long long> prefix(n + 1, 0);
for (int i = 0; i < n; i++)
    prefix[i + 1] = prefix[i] + nums[i];
```

For `nums = [3, -1, 4, 2]`:

| `i`         | 0   | 1   | 2   | 3   | 4   |
| ----------- | --- | --- | --- | --- | --- |
| `prefix[i]` | 0   | 3   | 2   | 6   | 8   |

## Range sums in O(1)

The sum of `nums[l..r]` (both ends included) is everything up to `r` minus everything before `l`:

$$\text{sum}(l, r) = \text{prefix}[r + 1] - \text{prefix}[l]$$

So `sum(1, 3)` is `prefix[4] - prefix[1] = 8 - 3 = 5`, which is $-1 + 4 + 2$.

> [!tip] Why the extra zero
> With `prefix[0] = 0`, a range starting at index 0 needs no special case: `sum(0, r) = prefix[r + 1] - prefix[0]`.
> Most prefix-sum bugs are off-by-one errors from mixing up "first `i` elements" and "up to index `i`". Pick the
> `n + 1` convention and write the formula down before coding.

Use `long long` for the prefix array whenever many values could add up past about $2.1 \times 10^9$: even if each
`nums[i]` fits in an `int`, their running total may not.

## Counting subarrays with a target sum

Now the more powerful idea. A subarray `[l, r]` has sum `k` exactly when

$$\text{prefix}[r + 1] - \text{prefix}[l] = k \quad\Longleftrightarrow\quad \text{prefix}[l] = \text{prefix}[r + 1] - k.$$

So as you scan the array, at each right end you need to know **how many earlier prefix values equal
`current - k`**. A hash map from prefix value to how many times it has appeared answers that in $O(1)$:

```cpp
long long countSum(const std::vector<int>& nums, long long k) {
    std::unordered_map<long long, int> seen;
    seen[0] = 1;                    // the empty prefix, for subarrays starting at 0
    long long running = 0, count = 0;
    for (int x : nums) {
        running += x;               // running == prefix[r + 1]
        auto it = seen.find(running - k);
        if (it != seen.end()) count += it->second;
        seen[running]++;            // record after the lookup
    }
    return count;
}
```

The order inside the loop matters: you look up first and record the current prefix afterwards, so a subarray is
never empty. Each element does one lookup and one insert, giving $O(n)$ time on average and $O(n)$ space.

> [!note] Why not a sliding window?
> A sliding window grows and shrinks a range and relies on "adding an element only increases the sum". With
> negative numbers that is false, so the window cannot decide when to shrink. Prefix sums plus a hash map don't care
> about signs.

You can control **which** earlier prefixes count by controlling **when** you add them to the map. The version above
makes every earlier prefix available immediately; delaying an insert (or removing one) restricts which left ends are
allowed, which is how you handle extra conditions on the subarray.

## In two dimensions

The same idea works on a grid. Let `P[i][j]` be the sum of the rectangle from `(0, 0)` up to but not including row
`i` and column `j`. Any rectangle's sum is then four lookups (inclusion–exclusion):

$$P[r_2+1][c_2+1] - P[r_1][c_2+1] - P[r_2+1][c_1] + P[r_1][c_1].$$

> [!question]- nums = [2, 2, 2]. How many subarrays have sum 4, and which prefix values match?
> Two: [2, 2] at indices 0–1 and 1–2. The prefixes are 0, 2, 4, 6; at prefix 4 the map has 0 once, and at prefix 6
> it has 2 once.

## Key takeaways

- `prefix[0] = 0`, `prefix[i + 1] = prefix[i] + nums[i]`; the sum of `[l, r]` is `prefix[r + 1] - prefix[l]`.
- Building costs $O(n)$; each range query is then $O(1)$. Use `long long` for running sums.
- Count subarrays with sum `k` by looking up `current - k` in a map of earlier prefix counts, then recording
  `current`.
- This works with negative numbers, where a sliding window fails.
- When you insert prefixes into the map decides which left ends are allowed.
