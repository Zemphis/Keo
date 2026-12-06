---
id: intervals
version: 1
---

# Intervals

Meetings, bookings, time ranges, segments of a line: interval problems are everywhere in interviews. Almost all of them
start the same way, by **sorting**, and then make one pass. The details that trip people up are the overlap test and
whether endpoints are included.

## Representing intervals

An interval is a pair `[start, end]`. Decide whether the end is **inclusive** (`[1, 5]` contains 5) or **exclusive**
(`[1, 5)` stops just before 5). Time bookings are usually half-open: a meeting `[9, 10)` and another `[10, 11)` don't
clash. Read the problem statement carefully; it changes the comparisons.

## The overlap test

Two intervals overlap when each starts before the other ends:

```cpp
// half-open [a0, a1) and [b0, b1)
bool overlap = a0 < b1 && b0 < a1;
// closed [a0, a1] and [b0, b1]: touching counts
bool overlapClosed = a0 <= b1 && b0 <= a1;
```

Thinking "they **don't** overlap when one ends before the other starts" and negating it is a reliable way to derive
this.

## Merging overlapping intervals

Sort by start; then each interval either overlaps the last merged one (extend it) or starts a new one.

```cpp
std::vector<std::vector<int>> merge(std::vector<std::vector<int>> iv) {   // closed intervals
    std::sort(iv.begin(), iv.end());                 // by start, then end
    std::vector<std::vector<int>> out;
    for (auto& x : iv) {
        if (!out.empty() && x[0] <= out.back()[1])
            out.back()[1] = std::max(out.back()[1], x[1]);   // overlaps: extend
        else
            out.push_back(x);                         // gap: new interval
    }
    return out;
}
```

The `max` matters: an interval nested inside the previous one must not shrink it. After merging, the gaps between
consecutive merged intervals are exactly the uncovered stretches, which answers "find the free time" questions.

**Why sorting by start works:** once sorted, an interval can only overlap the current merged block or start after it;
it can't overlap an earlier block, because that block ended before the current one started.

## Counting overlaps: the sweep line

"How many intervals are active at once?" Turn each interval into two events, `+1` at its start and `-1` at its end, sort
the events by time, and keep a running total:

```cpp
std::vector<std::pair<int, int>> ev;                 // {time, +1 or -1}
for (auto& x : iv) { ev.push_back({x[0], +1}); ev.push_back({x[1], -1}); }
std::sort(ev.begin(), ev.end());                     // at equal times, -1 sorts before +1
int active = 0, peak = 0;
for (auto& [t, d] : ev) { active += d; peak = std::max(peak, active); }
```

With half-open intervals, an end and a start at the same time shouldn't count as overlapping, so ends must be processed
first; sorting pairs does that automatically because `-1 < +1`.

## Choosing the sort key

| Goal                                        | Sort by        |
| ------------------------------------------- | -------------- |
| Merge, find gaps, total covered length      | start          |
| Maximum number of non-overlapping intervals | end (greedy)   |
| Peak overlap, rooms needed                  | events by time |

> [!question]- Merging [1, 3], [2, 6], [8, 10], [9, 9] (closed intervals): what is the result?
> [1, 6] and [8, 10]. [9, 9] lies inside [8, 10], which the `max` keeps intact.

## Key takeaways

- Decide whether ends are inclusive or exclusive; it changes `<` versus `<=`.
- Half-open intervals overlap when `a0 < b1 && b0 < a1`.
- Merge by sorting on start and extending the last block with `max`; gaps between blocks are the free time.
- Sweep line: `+1`/`-1` events sorted by time give the number active at once.
- Sort by start to merge, by end to pick the most non-overlapping intervals.
