## Intuition

Airing the most valuable slot first can block two neighbours worth more together, so greedy fails. Decide one slot at a
time: for the last slot considered, either skip it or air it, in which case the two slots before it must stay empty.

## The DP

- **State**: `best[i]` = largest revenue using only slots `0..i-1`.
- **Transition**: skip slot `i - 1` (`best[i - 1]`), or air it and use the best from the first `i - 3` slots
  (`offers[i - 1] + best[i - 3]`, with 0 when `i < 3`).
- **Base**: `best[0] = 0`. **Answer**: `best[n]`.

## Why it's correct

Any valid schedule for the first `i` slots either leaves slot `i - 1` empty (so it's a valid schedule for the first `i - 1`)
or airs it (so slots `i - 3` and `i - 2` are empty and the rest is a valid schedule for the first `i - 3`). The recurrence
takes the better of the two best possibilities.

## Complexity

- Time: $O(n)$.
- Space: $O(n)$, or $O(1)$ by keeping only the last three values.

## Common mistakes

Using the "no two adjacent" recurrence (`best[i - 2]`), which allows ads only one slot apart. Starting with the largest
offer.

```python
def best_ad_revenue(offers: list[int]) -> int:
    n = len(offers)
    best = [0] * (n + 1)  # best[i] = top revenue using only the first i slots
    for i in range(1, n + 1):
        air = offers[i - 1] + (best[i - 3] if i >= 3 else 0)  # slots i-2 and i-1 stay empty
        best[i] = max(best[i - 1], air)
    return best[n]
```
