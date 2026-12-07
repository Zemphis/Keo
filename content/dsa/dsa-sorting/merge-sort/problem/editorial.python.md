## Intuition

Checking every pair is $O(n^2)$, too slow for $10^5$ days. Divide and conquer splits the pairs into three groups: both
days in the left half, both in the right half, or one in each. The first two are smaller instances of the same problem.
For the cross pairs, the left day is always the earlier one, so only the **values** matter, and once both halves are
sorted they can be counted in linear time.

## Algorithm

`sort_and_count(lo, hi)` sorts `a[lo..hi)` and returns its big drops:

1. Recurse on both halves (they come back sorted, with their counts).
2. Count cross pairs: for each `y` in the right half (in increasing order), advance a pointer `i` in the left half past
   every value `<= y + d`. All of `a[i..mid)` exceed `y + d`, so add `mid - i`. As `y` grows, `y + d` grows, so `i`
   never moves back.
3. Merge the halves as in merge sort.

## Why it's correct

Each pair of days is split apart at exactly one level of the recursion, the first level whose midpoint separates them,
and is counted there as a cross pair, so every pair is counted once. At that point the left element is the earlier day
and sorting within each half doesn't change which side an element is on.

## Complexity

- Time: $O(n \log n)$: each level does a linear count plus a linear merge.
- Space: $O(n)$ for the buffer.

## Common mistakes

Counting during the merge
with the plain inversion formula only works for `d = 0`; with `d > 0` the condition differs from the merge's comparison,
so a separate two-pointer pass is cleaner.

```python
def count_drops(prices: list[int], d: int) -> int:
    # Returns (sorted copy of a, number of pairs i < j in a with a[i] - a[j] > d).
    def sort_and_count(a: list[int]) -> tuple[list[int], int]:
        if len(a) <= 1:
            return a, 0
        mid = len(a) // 2
        left, c1 = sort_and_count(a[:mid])
        right, c2 = sort_and_count(a[mid:])
        count = c1 + c2
        # Cross pairs: x in the left half (earlier day), y in the right half, x > y + d.
        i = 0
        for y in right:
            while i < len(left) and left[i] <= y + d:
                i += 1
            count += len(left) - i  # left[i:] are all > y + d
        # Standard merge.
        merged = []
        p = q = 0
        while p < len(left) and q < len(right):
            if left[p] <= right[q]:
                merged.append(left[p])
                p += 1
            else:
                merged.append(right[q])
                q += 1
        merged.extend(left[p:])
        merged.extend(right[q:])
        return merged, count

    return sort_and_count(list(prices))[1]
```
