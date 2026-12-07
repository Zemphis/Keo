## Intuition

With at most 20 snacks there are at most $2^{20} \approx 10^6$ packs, few enough to check every one. Generate subsets with
include/skip recursion, carrying the running total.

## Algorithm

`count_from(i, sum, non_empty)`:

- if all snacks have been decided, return 1 when the pack is non-empty and `lo <= sum <= hi`, else 0;
- otherwise return the count when snack `i` is skipped plus the count when it is taken (adding its calories).

The answer is `count_from(0, 0, False)`.

## Why it's correct

Each root-to-leaf path of the recursion makes one decision per snack, so the leaves correspond one-to-one to subsets, and
each leaf checks its subset's total. Snacks with equal calories are separate decisions, so they count as different packs.

## Complexity

- Time: $O(2^n)$ leaves, constant work each (sums are built incrementally).
- Space: $O(n)$ recursion depth.

## Common mistakes

Pruning when the total exceeds `hi`: with negative calories, a later snack can bring it back into range. Counting the empty
pack. Treating equal calorie values as the same snack.

```python
def count_packs(calories: list[int], lo: int, hi: int) -> int:
    n = len(calories)

    # Counts subsets of calories[i:] that, added to `total`, land in [lo, hi] (non-empty overall).
    def count_from(i: int, total: int, non_empty: bool) -> int:
        if i == n:
            return 1 if non_empty and lo <= total <= hi else 0
        return count_from(i + 1, total, non_empty) + count_from(i + 1, total + calories[i], True)  # skip / take i

    return count_from(0, 0, False)
```
