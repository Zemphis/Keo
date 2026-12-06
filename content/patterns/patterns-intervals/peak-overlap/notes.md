---
id: peak-overlap
version: 1
---

# Sweep lines

"How many are happening at once?" questions (rooms needed, peak concurrent users, maximum chairs in use, busiest moment of
a server) are answered by a **sweep line**: imagine a vertical line moving along the timeline, and keep a running count of
the intervals it currently crosses. The count only changes at interval starts and ends, so only those moments need
processing.

## Events

Turn each interval into two events:

- at its **start**, the count goes up (by 1, or by its weight);
- at its **end**, the count goes down.

Sort all events by time and add them up in order; the largest running total is the peak.

```cpp
std::vector<std::pair<long long, long long>> ev;   // {time, change}
for (auto& m : meetings) {
    ev.push_back({m[0], +m[2]});                    // weight m[2] arrives
    ev.push_back({m[1], -m[2]});                    // and leaves
}
std::sort(ev.begin(), ev.end());
long long cur = 0, peak = 0;
for (auto& [t, d] : ev) { cur += d; peak = std::max(peak, cur); }
```

$O(n \log n)$ for sorting, then one pass.

## Ties at the same time

When one interval ends at time `t` and another starts at `t`:

- **half-open** intervals (`[s, e)`): they don't overlap, so process the **end first**. Sorting `{time, change}` pairs puts
  negative changes before positive ones automatically.
- **closed** intervals (`[s, e]`): they do overlap at `t`, so process the **start first** (for example sort by time, then by
  change descending).

Getting this wrong over-counts or under-counts the peak by exactly the touching intervals, which is the usual hidden-test
failure.

## Alternatives

- **Min-heap of end times**: sort intervals by start; for each, pop every end time `<=` its start (those rooms are free),
  push its end; the heap's size is the number in use. Same complexity, and it also tells you **which** room becomes free.
- **Difference array**: if times are small integers, add `+w` at `start` and `-w` at `end` in an array and take prefix sums.
  $O(n + T)$, no sorting, but only when the time range $T$ is small.

## Beyond counting

The same sweep finds **when** the peak happens (record the time when `cur` hits a new maximum), the total time with at
least k active intervals (accumulate elapsed time between events while `cur >= k`), and points covered by the most
intervals.

> [!question]- Meetings [0, 30) needing 4 chairs, [5, 10) needing 2 and [15, 20) needing 3. Peak chairs?
> 7: during [15, 20) the 4-chair and 3-chair meetings run together; the 2-chair meeting never overlaps the 3-chair one.

## Key takeaways

- Sweep line: +weight at starts, −weight at ends, sort by time, track the running total's maximum.
- Half-open intervals: ends before starts at equal times; closed intervals: starts first.
- Min-heap of end times is an equivalent alternative; a difference array works for small integer times.
- $O(n \log n)$; use `long long` when weights add up.
