## Intuition

If stalls `l..r` cover the list, any longer stretch containing them does too. So for each right end `r` there is a
latest left end that still works, and it never moves left as `r` grows. That is the shape of a shortest-window
sliding window: expand right until the list is covered, then shrink from the left while it stays covered.

## Algorithm

1. Count `required`, the number of types with `need[t] > 0`.
2. Keep `have[t]` (units of type `t` in the window) and `met` (types whose need is covered).
3. For each `r`: add `stock[r]` to `have[type[r]]`; if that type went from short to covered, `met += 1`.
4. While `met == required`: record `r - l + 1`, remove stall `l` (if its type drops from covered to short, `met--`),
   and move `l` right.
5. Return the best length, or `-1` if no window was ever valid.

## Why it's correct

At every step `met == required` exactly when the window covers the list, because `met` changes only when a type
crosses its threshold. For each `r`, the inner loop records every valid window ending at `r` until the window stops
being valid, so it records the shortest one; and no shorter valid window can start left of the final `l`, since
those were already shrunk past or recorded for an earlier `r`.

## Complexity

- Time: $O(n + m)$: each stall enters and leaves the window once.
- Space: $O(m)$ for `have`.

## Common mistake

Incrementing `met` with `have[t] == need[t]`. Stock comes in chunks, so the count can jump from below the need to
above it without ever equalling it, and the window is never seen as valid. Compare "covered before" with "covered
after" instead.

```python
def shortest_stretch(type: list[int], stock: list[int], need: list[int]) -> int:
    required = sum(1 for x in need if x > 0)  # types with a positive need
    have = [0] * len(need)
    met = left = 0
    best = None
    for right, t in enumerate(type):
        before = have[t] >= need[t]
        have[t] += stock[right]
        if need[t] > 0 and not before and have[t] >= need[t]:  # type t just became covered
            met += 1
        while met == required:  # valid: record, then try a shorter stretch
            if best is None or right - left + 1 < best:
                best = right - left + 1
            u = type[left]
            was = have[u] >= need[u]
            have[u] -= stock[left]
            if need[u] > 0 and was and have[u] < need[u]:
                met -= 1
            left += 1
    return -1 if best is None else best
```
