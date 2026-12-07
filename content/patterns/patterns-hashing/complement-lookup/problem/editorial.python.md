## Intuition

A dish costing `p` can only pair with dishes costing exactly `budget - p`. Instead of scanning the menu for them, keep a
count of every price seen so far; then each dish's number of partners among earlier dishes is a single lookup.

## Algorithm

1. `seen` maps price → number of earlier dishes with that price.
2. For each price `p`: add `seen[budget - p]` to the answer, then increment `seen[p]`.

## Why it's correct

Each pair `i < j` is counted exactly once: when dish `j` is processed, dish `i` is already in `seen`, and only then.
Looking up before inserting means a dish never pairs with itself, even when `p == budget - p` (as with two 5s for a
budget of 10). Duplicates are handled by the counts: a new dish pairs with every earlier dish of the right price.

## Complexity

- Time: $O(n)$ on average.
- Space: $O(n)$.

## Common mistakes

Inserting before looking up, which pairs a half-budget dish with itself. Using a set instead of counts, which undercounts
when prices repeat (example 2 would give 2 instead of 3).

```python
from collections import defaultdict


def count_budget_pairs(prices: list[int], budget: int) -> int:
    seen = defaultdict(int)  # price -> dishes with that price so far
    pairs = 0
    for p in prices:
        pairs += seen.get(budget - p, 0)  # p pairs with each earlier partner
        seen[p] += 1  # record after looking up: no self-pairs
    return pairs
```
