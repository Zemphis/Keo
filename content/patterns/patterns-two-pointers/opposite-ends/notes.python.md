---
id: opposite-ends
version: 1
---

# Pairs from opposite ends

The opposite-ends technique answers pair questions on sorted data in one pass. This lesson applies it to an
**optimisation** question rather than an exact match: instead of stopping when the target is hit, you track the best
pair seen while the pointers move inward.

## The loop

```python
l, r = 0, len(a) - 1
while l < r:
    s = a[l] + a[r]
    # ... use s: record an answer, compare with the best so far ...
    if s < target:
        l += 1              # need a larger sum
    else:
        r -= 1              # need a smaller sum (or equal: either move is fine once recorded)
```

## Why moving inward never skips the best pair

Suppose `a[l] + a[r] < target`. Every pair `(l, j)` with `l < j < r` has a sum **at most** `a[l] + a[r]`, so it is even
further below the target. None of those pairs can be closer than the one just examined, so `l` can be retired. The mirror
argument retires `r` when the sum is too large. Each step retires one index, so all useful pairs are effectively
examined in $O(n)$ steps.

The same reasoning powers several questions:

| Question                                | What to record at each step      |
| --------------------------------------- | -------------------------------- |
| Does a pair hit the target exactly?     | stop when `s == target`          |
| Closest sum to the target               | `min(best, abs(s - target))`     |
| Largest sum that doesn't exceed a limit | `max(best, s)` when `s <= limit` |
| Count pairs below a limit               | add `r - l` when `s < limit`     |

## Practical details

- **No overflow**: Python ints are exact, so sums of large values need no care (in C++ or Java they'd need 64 bits).
- **Equal sums**: when `s == target`, the distance is 0 and you can stop early.
- **Unsorted input**: sort first ($O(n \log n)$) when positions don't matter.
- **At least two elements**: the loop needs `l < r`; check sizes in the problem constraints.

> [!example] Palindromes use the same shape
> Comparing `s[l]` with `s[r]` and moving both inward checks a palindrome in $O(n)$; the pointers meet in the middle.

> [!question]- In [1, 3, 8, 10] with target 12, which pair is closest and how far is it?
> 3 + 8 = 11 or 1 + 10 = 11, both 1 away. No pair sums to exactly 12.

## Key takeaways

- Opposite-end pointers on sorted data examine all useful pairs in $O(n)$.
- A too-small sum retires the left element; a too-large sum retires the right one.
- For optimisation questions, record the best value at each step instead of stopping at a match.
- Track the best with `abs(s - target)`; start it at `float("inf")`.
