## Intuition

To keep the worst delay small, the job whose customer arrives soonest should not wait behind jobs whose customers come
later. That suggests printing in order of deadline, and an exchange argument confirms it.

## Algorithm

1. Sort the jobs by deadline.
2. Print them back to back, tracking the finish time, and record the largest `finish - deadline` (at least 0).

## Why it's correct

Take any order with two neighbouring jobs `a, b` where `deadline[a] > deadline[b]`. Swap them. Jobs before and after the
pair finish at the same times. Job `b` now finishes earlier, so its delay can't grow. Job `a` now finishes when `b`
used to, and since its deadline is later than `b`'s, its new delay is at most `b`'s old delay. So the largest delay
doesn't increase. Swapping out-of-order neighbours until none remain (as bubble sort would) reaches deadline order, so
deadline order is at least as good as any order.

## Complexity

- Time: $O(n \log n)$.
- Space: $O(n)$ for the order.

## Common mistakes

Sorting by duration (that minimises the **total** completion time, a different goal). Starting `worst` at a negative value instead of 0, which would report
early finishes as negative delays.

```python
def min_worst_delay(durations: list[int], deadlines: list[int]) -> int:
    order = sorted(range(len(durations)), key=lambda i: deadlines[i])  # earliest deadline first
    time = worst = 0
    for i in order:
        time += durations[i]
        worst = max(worst, time - deadlines[i])
    return worst
```
