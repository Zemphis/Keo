---
id: binary-search-answer
version: 1
---

# Binary search on the answer

Some optimisation problems are hard to solve directly but easy to **check**: "what is the smallest truck capacity that
ships everything in 5 days?" is hard; "can a truck of capacity 40 do it in 5 days?" is a simple greedy loop. If the
check is monotonic in the candidate answer, you can binary search over the answers themselves.

## The shape

You need two things:

1. A range of possible answers `[lo, hi]`: numbers, not array indices.
2. A **monotonic** check `feasible(x)`: once it becomes true, it stays true (or once false, stays false). For a minimum
   capacity: if capacity 40 works, 41 works too.

Then the answer is the boundary: the smallest `x` with `feasible(x)` true (or the largest `x` for "maximise" problems).

```python
# Smallest x in [lo, hi] with feasible(x) true; assumes feasible(hi) is true.
lo, hi = min_possible, max_possible
while lo < hi:
    mid = (lo + hi) // 2
    if feasible(mid):
        hi = mid          # mid works; maybe something smaller does too
    else:
        lo = mid + 1      # mid fails; the answer is larger
return lo
```

For "largest x with feasible(x) true", mirror it and round `mid` **up** so the loop always makes progress:

```python
while lo < hi:
    mid = (lo + hi + 1) // 2
    if feasible(mid):
        lo = mid          # mid works; maybe something larger does too
    else:
        hi = mid - 1
```

## Choosing the bounds

Pick `lo` and `hi` so the answer is guaranteed inside:

- **Minimum capacity** to ship packages: at least the heaviest single package (`lo`), at most the total weight (`hi`,
  one trip).
- **Maximum minimum distance** between chosen points: at least 0, at most (largest − smallest position).

Bounds that are too tight give wrong answers; bounds that are a little too loose only cost a step or two.

## The greedy check

The check is usually a single greedy pass, $O(n)$:

```python
# Can packages, in order, be shipped in at most `days` trips of capacity cap?
def feasible(w: list[int], days: int, cap: int) -> bool:
    used, load = 1, 0
    for x in w:
        if x > cap:
            return False
        if load + x > cap:   # start a new trip
            used += 1
            load = 0
        load += x
    return used <= days
```

Greedy is right here because packing as much as possible into the current trip never makes later trips harder: any
valid plan can be shifted so earlier trips are fuller without exceeding the capacity.

## Cost

Total time is (cost of one check) × (number of iterations) $= O(n \log R)$ where $R = hi - lo$. With answers up to
$10^{14}$ that is still only about 47 iterations. Python ints handle any bound, but each check runs in Python, so keep the check itself $O(n)$.

## Doubles

When the answer is a real number (a speed, a radius), loop a fixed number of times (60–100 halvings) instead of
`while (lo < hi)`, which may never terminate with floating point, and return `lo` or `hi` within the needed precision.

> [!tip] Spotting the pattern
> Phrases like "minimum possible maximum", "maximum possible minimum", "smallest capacity/speed/time such that…" are
> strong hints. Ask: "if I guess the answer, can I check it quickly, and does a bigger guess only make it easier?"

> [!question]- Shipping weights [3, 2, 2, 4] in 2 trips: what is the smallest capacity?
> 6: trips [3, 2] and [2, 4]. Capacity 5 needs three trips.

## Key takeaways

- Binary search over candidate answers when a check `feasible(x)` is monotonic.
- First true: keep `mid` with `hi = mid`. Last true: keep `mid` with `lo = mid` and round `mid` up.
- Choose bounds that surely contain the answer (largest item to total, 0 to the full span).
- The check is usually a greedy $O(n)$ pass; total $O(n \log R)$.
- For real-valued answers, run a fixed number of iterations rather than looping until the bounds meet.
