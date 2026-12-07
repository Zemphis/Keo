## Intuition

Choosing coins that sum to `amount`, each at most once, is a combinations search. Equal coin values would make the plain
search list the same way to pay several times, so sort the coins and, at each depth, try each **value** only once.

## Algorithm

1. Sort `coins`.
2. `pay(start, remaining)`: if `remaining == 0`, record the current list. Otherwise, for `i` from `start`:
   - skip `coins[i]` if `i > start` and it equals `coins[i - 1]`;
   - stop if `coins[i] > remaining` (all later coins are at least as large);
   - take it, recurse with `start = i + 1` and `remaining - coins[i]`, then remove it.

## Why it's correct

Every valid multiset can be built by choosing its values in non-decreasing order, always using the earliest unused copy of
each value. The search generates exactly those choice sequences: within one depth it tries each distinct value once, and
deeper levels may use later copies of the same value. So each multiset appears exactly once. Because coins are sorted and
choices increase, the lists are non-decreasing and come out in lexicographic order.

## Complexity

- Time: exponential in the worst case ($O(2^n \cdot n)$ for $n \le 20$), heavily pruned by the remaining amount.
- Space: $O(n)$ recursion plus the output.

## Common mistakes

Checking `i > 0` instead of `i > start`, which forbids using two equal coins ([4, 4] in example 2 would be missed).
Recursing with `i` instead of `i + 1`, which reuses the same coin. Removing duplicates at the end with a set instead of
avoiding them, which works but wastes time and must still sort the output.

```python
def exact_change(coins: list[int], amount: int) -> list[list[int]]:
    coins = sorted(coins)
    out = []
    cur = []

    def pay(start: int, remaining: int) -> None:
        if remaining == 0:
            out.append(cur[:])
            return
        for i in range(start, len(coins)):
            if i > start and coins[i] == coins[i - 1]:  # this value was already tried at this depth
                continue
            if coins[i] > remaining:  # sorted: every later coin is too big too
                break
            cur.append(coins[i])
            pay(i + 1, remaining - coins[i])  # each coin at most once
            cur.pop()

    pay(0, amount)
    return out
```
