## Intuition

The ranking is a sort with three rules, each used only to break the previous one's ties. That is exactly how tuples
compare, so a single key `(total, penalties, name)` captures the whole ranking.

## Algorithm

1. The three lists line up by position, so sort the positions `0 .. n-1`.
2. Key for position `i`: `(times[i] + 20 * penalties[i], penalties[i], names[i])`.
3. Return `[names[i] for i in order]`.

Zipping the lists into tuples (`sorted(zip(totals, penalties, names))`) works just as well, because the tuple's own
order is the ranking.

## Why it's correct

Python compares tuples item by item and moves to the next item only on a tie, which is rule 1, then rule 2, then rule 3. All three rules ask for "smaller first", so no part needs negating. Names are unique, so no two keys are equal and
the order is fully decided.

## Complexity

- Time: $O(n \log n)$ for the sort (the key is computed once per runner).
- Space: $O(n)$ for the order and the keys.

## Common mistakes

Forgetting to add the penalty seconds before comparing. Sorting each list separately, which breaks the link between a
name and its time. Calling `names.sort()` and then trying to use `times` by the same index.

```python
def rank_runners(names: list[str], times: list[int], penalties: list[int]) -> list[str]:
    order = sorted(
        range(len(names)),
        key=lambda i: (times[i] + 20 * penalties[i], penalties[i], names[i]),
    )
    return [names[i] for i in order]
```
