---
id: fixed-window
version: 1
---

# Fixed-size windows

The simplest sliding window has a size you are given: "every 5 consecutive days", "each block of k songs". There is no
shrinking logic to get wrong, but there are still off-by-one traps, and the payoff is real: $O(n)$ instead of
$O(n \cdot k)$.

## From recomputing to sliding

The direct approach sums each window from scratch:

```cpp
for (int s = 0; s + k <= n; s++) {
    long long total = 0;
    for (int i = s; i < s + k; i++) total += a[i];   // k steps per window
    // use total
}
```

That is $n - k + 1$ windows times $k$ steps. With $n = 10^5$ and $k = 5 \times 10^4$ it is over $10^9$ steps.

Neighbouring windows share all but two elements. Moving from window `[s, s + k - 1]` to `[s + 1, s + k]` drops
`a[s]` and adds `a[s + k]`. So keep a running total and update it in $O(1)$:

```cpp
long long total = 0;
for (int r = 0; r < n; r++) {
    total += a[r];                 // a[r] enters
    if (r >= k) total -= a[r - k]; // a[r - k] leaves
    if (r >= k - 1) {
        int start = r - k + 1;     // window is [start, r]
        // use total
    }
}
```

## Getting the indices right

With the right end `r` driving the loop:

- the window is `[r - k + 1, r]`;
- the first full window ends at `r = k - 1`;
- the element leaving when `r` arrives is `a[r - k]`, which exists only when `r >= k`;
- there are `n - k + 1` windows in total.

> [!tip] Check the first and last window
> Plug `r = k - 1` and `r = n - 1` into your formulas. The first should give start 0, the last start `n - k`. Most
> fixed-window bugs are a window of size k ± 1 that these two checks catch.

## Beyond sums

Anything you can **add** an element to and **remove** an element from in $O(1)$ works the same way:

- a count of elements meeting a condition (`if (a[r] > t) cnt++;` and the reverse when leaving);
- a frequency map, for "how many distinct values in each window of size k";
- a running product of non-zero values plus a zero counter.

The window **maximum** or **minimum** is different: when the maximum leaves, you don't know the next one without
rescanning. That needs a monotonic deque, a separate technique.

## Ties and "best" windows

When a problem asks for the best window, read how ties are broken. "Earliest" means you update only on a strict
improvement (`<`, not `<=`), so the first best window stays recorded.

> [!example] Averages
> "Windows with average at most T" is the same as "sum at most T · k", since every window has the same length k.
> Comparing sums avoids floating-point division.

> [!question]- n = 8, k = 3. How many windows are there, and which index leaves when r = 5 arrives?
> $8 - 3 + 1 = 6$ windows. When `r = 5` arrives, `a[5 - 3] = a[2]` leaves, and the window becomes `[3, 5]`.

## Key takeaways

- Keep a running aggregate: add `a[r]`, subtract `a[r - k]` once `r >= k`.
- The window ending at `r` is `[r - k + 1, r]`; the first is complete at `r = k - 1`; there are `n - k + 1`.
- $O(n)$ time and $O(1)$ extra space for sums and counts.
- Works for anything with $O(1)$ add/remove; window max/min needs a monotonic deque.
- For the earliest best window, update only on strict improvement; compare sums instead of averages.
