## Intuition

With at most 20 snacks there are at most $2^{20} \approx 10^6$ packs, few enough to check every one. Generate subsets with
include/skip recursion, carrying the running total.

## Algorithm

`countFrom(i, sum, nonEmpty)`:

- if all snacks have been decided, return 1 when the pack is non-empty and `lo <= sum <= hi`, else 0;
- otherwise return the count when snack `i` is skipped plus the count when it is taken (adding its calories).

The answer is `countFrom(0, 0, false)`.

## Why it's correct

Each root-to-leaf path of the recursion makes one decision per snack, so the leaves correspond one-to-one to subsets, and
each leaf checks its subset's total. Snacks with equal calories are separate decisions, so they count as different packs.

## Complexity

- Time: $O(2^n)$ leaves, constant work each (sums are built incrementally).
- Space: $O(n)$ recursion depth.

## Common mistakes

Pruning when the total exceeds `hi`: with negative calories, a later snack can bring it back into range. Counting the empty
pack. Treating equal calorie values as the same snack.

```cpp
int countFrom(const vector<int>& calories, int i, int sum, bool nonEmpty, int lo, int hi) {
    if (i == (int)calories.size()) return (nonEmpty && lo <= sum && sum <= hi) ? 1 : 0;
    return countFrom(calories, i + 1, sum, nonEmpty, lo, hi)
           + countFrom(calories, i + 1, sum + calories[i], true, lo, hi);
}

int countPacks(const vector<int>& calories, int lo, int hi) {
    return countFrom(calories, 0, 0, false, lo, hi);
}
```
