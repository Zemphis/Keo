---
id: exactly-k-windows
version: 1
---

# Counting windows with exactly K

Counting windows where some quantity is **at most** K is a standard sliding window. Counting where it is **exactly**
K looks like a small change, but it breaks the window's logic. The fix is a one-line identity, plus the discipline to
check that the quantity you are counting really is monotone.

## Why "exactly" is hard to slide

Take "subarrays with exactly 2 distinct values". The window `[1, 2, 1]` qualifies. Shrinking it to `[2, 1]` still
qualifies, but shrinking to `[1]` doesn't, and growing it might or might not. For a fixed right end, the valid left
ends form a **range in the middle**, not a prefix. A single left pointer can't describe a range with two ends, so the
`r - l + 1` counting trick doesn't apply directly.

"At most K" doesn't have this problem: for a fixed right end, every left end from some `l` up to `r` is valid, so
there are exactly `r - l + 1` of them.

## The identity

Every window with at most K satisfies either "exactly K" or "at most K − 1", never both. So

$$\text{exactly}(K) = \text{atMost}(K) - \text{atMost}(K - 1).$$

Write one `atMost` function and call it twice. Define `atMost(-1) = 0` (no window has fewer than zero of anything)
so `K = 0` needs no special case.

```python
from collections import defaultdict


def at_most(a: list[int], K: int) -> int:
    if K < 0:
        return 0
    count = defaultdict(int)
    distinct = l = total = 0
    for r, x in enumerate(a):
        if count[x] == 0:
            distinct += 1
        count[x] += 1
        while distinct > K:
            count[a[l]] -= 1
            if count[a[l]] == 0:
                distinct -= 1
            l += 1
        total += r - l + 1          # windows [l..r], [l+1..r], ..., [r..r]
    return total
```

Each call is $O(n)$, so the whole count is $O(n)$, and the answer can be as large as $n(n+1)/2$ (about $5 \times 10^9$ for $n = 10^5$), which Python ints hold exactly.

## The monotonicity check

The identity only works if `atMost` itself is a valid window, which needs the quantity to be **monotone**: adding an
element to a window can only keep it the same or increase it, and removing can only keep it or decrease it. Check
this for whatever you are counting:

| Quantity in the window                        | Monotone?                                              |
| --------------------------------------------- | ------------------------------------------------------ |
| number of distinct values                     | yes                                                    |
| number of odd elements                        | yes                                                    |
| number of values that appear at least twice   | yes: a count only grows when an element is added       |
| sum, with non-negative values                 | yes                                                    |
| sum, with negative values                     | no (use prefix sums)                                   |
| number of values that appear **exactly once** | no: adding a second copy removes a value from this set |

> [!warning] Track threshold crossings
> If the quantity is "values with count ≥ c", update it when a count goes from c − 1 to c (on add) or c to c − 1
> (on remove). Any other transition leaves the quantity unchanged.

## When a direct approach exists

For some quantities, like "exactly K odd numbers", you can also count with prefix sums and a hash map (how many
earlier prefixes had K fewer odd numbers). The `atMost` difference works for any monotone quantity, including ones
like "distinct values" that prefix sums can't express, which makes it the more general tool.

> [!example] By hand
> `a = [1, 2, 1, 2]`, exactly 2 distinct values. atMost(2) counts all 10 subarrays; atMost(1) counts the 4
> single-element ones. So exactly(2) = 10 − 4 = 6.

> [!question]- Is "the window's maximum is at most K" monotone? Could you count "maximum exactly K" this way?
> Yes: adding elements can only raise the maximum. Exactly K = atMost(K) − atMost(K − 1) works for integer values.

## Key takeaways

- For a fixed right end, "exactly K" windows form a middle range of left ends, so one pointer can't count them.
- exactly(K) = atMost(K) − atMost(K − 1), with atMost(−1) = 0.
- atMost counts `r - l + 1` per right end after shrinking: $O(n)$ per call.
- The quantity must be monotone under adding and removing; check it before using the trick.
- Update threshold-based quantities only when a count crosses the threshold.
