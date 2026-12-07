---
id: minimize-maximum
version: 1
---

# Minimising the maximum

"Split the work so the busiest worker does as little as possible", "choose a capacity so no truck is overloaded": these
are **minimise the maximum** problems. Searching over all splits is exponential, but the question "can every part stay at
or below a cap `x`?" is easy to answer greedily and only gets easier as `x` grows. That monotonic check is a binary search
on the answer.

## The structure

1. **Candidate answers** are numbers: a maximum load `x`.
2. **Feasibility**: `fits(x)` asks whether a valid split exists with every part's load at most `x`.
3. **Monotonic**: if `fits(x)`, then `fits(x + 1)`. So find the smallest `x` with `fits(x)` true.

## Bounds

- **Lower bound**: at least the largest single item (it must go somewhere), and at least the total divided by the number of
  parts. The largest item alone is a safe `lo`; 0 also works and only costs a few extra iterations.
- **Upper bound**: the total of everything (one part could hold it all, if allowed). With other constraints, choose a value
  that is surely feasible.

Totals of $10^5$ items up to $10^9$ reach $10^{14}$; Python integers hold that without any special type.

## The greedy check

For contiguous parts (items must stay in order), fill the current part until the next item would break a rule, then start a
new part:

```python
def fits(w: list[int], max_parts: int, cap: int) -> bool:
    parts, load = 1, 0
    for x in w:
        if x > cap:
            return False                 # a single item is too heavy
        if load + x > cap:               # start a new part
            parts += 1
            load = 0
        load += x
    return parts <= max_parts
```

**Why greedy is right**: packing each part as full as possible never hurts. Any valid split can be shifted so its first
part takes at least as many items as greedy's first part, and the remaining items then form an easier instance. So greedy
uses the fewest parts possible for the cap, and if greedy needs too many, everyone does.

Extra rules fit the same shape: if a part may also hold **at most m items**, start a new part when the load **or** the item
count would exceed its limit. Both rules only ever force a new part earlier, so the "fill as much as allowed" argument
still holds.

## Putting it together

```python
lo, hi = 0, total                        # hi is feasible
while lo < hi:
    mid = (lo + hi) // 2
    if fits(w, k, mid):
        hi = mid
    else:
        lo = mid + 1
return lo
```

Cost: $O(n \log(\text{total}))$, about 47 greedy passes for totals up to $10^{14}$.

## Variants

- **Maximise the minimum** (spread points apart): flip the direction; find the largest `x` such that the check passes.
- **Non-contiguous** assignment (any item to any worker) is a different, much harder problem (it's NP-hard in general);
  check whether order must be kept before reaching for this pattern.

> [!question]- Items [5, 1, 4, 2], two contiguous parts. What is the smallest possible maximum load?
> 6: [5, 1] and [4, 2]. A cap of 5 needs three parts.

## Key takeaways

- Minimise the maximum = binary search on the cap with a monotonic feasibility check.
- Bounds: from 0 (or the largest item) up to the total (Python integers never overflow).
- Greedy check for contiguous parts: fill each part as much as the rules allow; extra per-part limits slot in naturally.
- $O(n \log(\text{total}))$; for "maximise the minimum", search for the largest feasible value.
- Make sure parts must be contiguous; arbitrary assignment is a different, harder problem.
