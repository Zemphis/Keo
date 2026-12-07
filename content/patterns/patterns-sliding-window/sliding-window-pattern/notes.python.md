---
id: sliding-window-pattern
version: 1
---

# Recognising sliding window

Sliding window is one of the most common interview patterns, and one of the easiest to misapply. This lesson is about
the decision: which problems want a window, which kind of window, and which look like window problems but aren't.

## The cues

Reach for a sliding window when **both** of these hold:

1. The question is about a **contiguous** stretch: a subarray, a substring, consecutive days, a run of songs.
   ("Subsequence" or "any subset" means something else.)
2. It asks for the **longest**, **shortest**, **best** or **number of** stretches that satisfy a condition.

Then check the third, easily forgotten requirement: the condition must be **monotone** in the window's size.

- For "at most" conditions ("at most 2 distinct letters", "sum at most S" with non-negative values): growing an
  invalid window never makes it valid again, and shrinking a valid window keeps it valid.
- For "at least" conditions ("contains every required item", "sum at least S" with non-negative values): growing a
  valid window keeps it valid, and shrinking an invalid window never fixes it.

Monotonicity is what lets the left edge only ever move right. Without it, you might need to move the left edge
_back_, and the $O(n)$ guarantee is gone.

> [!warning] Negative numbers break sum windows
> "Longest subarray with sum at most S" works with a window only if every value is non-negative. With negatives,
> adding an element can lower the sum, so an invalid window can become valid again. Use prefix sums (with a hash map
> or a sorted structure) instead.

## Fixed or variable?

| Shape              | Cue                                         | Loop                                                      |
| ------------------ | ------------------------------------------- | --------------------------------------------------------- |
| Fixed size         | "every window of length k", "k consecutive" | add `a[r]`, remove `a[r - k]`, record                     |
| Variable, longest  | "longest stretch with at most …"            | expand `r`; while invalid, shrink `l`; record `r - l + 1` |
| Variable, shortest | "shortest stretch containing …"             | expand `r`; while valid, record, then shrink `l`          |
| Counting           | "how many subarrays with …"                 | as longest, then add `r - l + 1` per `r`                  |

The variable template:

```python
l = 0
for r in range(n):
    add(a[r])                  # grow the window to include r
    while not valid():         # shrink until the condition holds again
        remove(a[l])
        l += 1
    best = max(best, r - l + 1)
```

Each index enters once and leaves once, so the loop is $O(n)$ apart from the cost of `add`, `remove` and `valid`.

## What state to keep

Keep just enough to answer `valid()` in $O(1)$:

- a running **sum** for sum conditions;
- a **count map** (or an array of 26 for letters) for "how many of each";
- a **counter of distinct keys** or "requirements met", updated only when a count crosses a threshold (0 → 1,
  1 → 0, or "reached what we need"). Scanning the map inside the loop would cost $O(\text{alphabet})$ per step.

## Counting windows

For each right end `r`, once the left edge is as far left as the condition allows, **every** start between `l` and
`r` also works (they are sub-windows of a valid window, and validity survives shrinking). So there are `r - l + 1`
valid windows ending at `r`, and adding that for every `r` counts them all.

"Exactly K" conditions are not monotone in that sense: shrinking a window with exactly K distinct values can drop it
to K - 1. Count them indirectly:

$$\text{exactly}(K) = \text{atMost}(K) - \text{atMost}(K - 1)$$

where each `atMost` is a normal counting window.

> [!example] Pattern or not?
>
> - "Longest substring with no repeated character": contiguous, longest, and adding a character can only create a
>   repeat. Variable window.
> - "Largest sum of k consecutive readings": fixed window.
> - "Count subarrays whose sum is exactly 0, values can be negative": contiguous, but not monotone. Prefix sums.
> - "Longest increasing subsequence": not contiguous. Not a window (dynamic programming).

> [!question]- Shortest subarray with sum at least S, all values positive: which window loop?
> The "shortest" loop: expand right; while the sum is at least S, record the length and shrink from the left.

## Key takeaways

- Window cues: contiguous stretch + longest/shortest/count + a condition that is monotone in the window size.
- Negative values break sum conditions; switch to prefix sums.
- Fixed windows add one element and remove one; variable windows expand right and shrink left, $O(n)$ total.
- Keep $O(1)$ state: a sum, a count map, and a counter updated when counts cross thresholds.
- Count windows with `r - l + 1` per right end; exactly(K) = atMost(K) − atMost(K − 1).
