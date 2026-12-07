---
id: intervals-pattern
version: 1
---

# Recognising interval problems

Meetings, bookings, shifts, ranges of IDs, segments on a line, ages of validity: anything with a **start** and an **end**
is an interval, and interval problems reuse a small toolkit. Recognising which tool fits is usually the whole difficulty.

## The cues

The input is a list of `[start, end]` pairs and the question is about how they relate: overlap, union, gaps, how many at
once, how few to keep or remove, how few to cover something.

## The toolkit

| Question                                                       | Tool                                                         |
| -------------------------------------------------------------- | ------------------------------------------------------------ |
| Merge overlapping ranges, total covered length, free gaps      | sort by **start**, extend the current block                  |
| How many overlap at the busiest moment, rooms needed           | **sweep line** of +1/−1 events, or a min-heap of end times   |
| Most non-overlapping intervals you can keep (fewest to remove) | sort by **end**, greedily keep each that fits                |
| Fewest intervals to cover a whole range                        | sort by start, repeatedly take the one reaching **farthest** |
| Does a new interval clash with existing ones?                  | sorted set of intervals, check neighbours                    |
| Values attached to intervals, maximise total with no overlap   | DP + binary search (weighted scheduling)                     |

## The overlap test

For half-open intervals `[a, b)` and `[c, d)`: they overlap when `a < d and c < b`. For closed intervals `[a, b]` and
`[c, d]`, touching counts: `a <= d and c <= b`. Decide which convention the problem uses before anything else; it changes `<`
versus `<=` everywhere, including in sweep-line tie-breaking.

## Sweep line in one picture

Turn each interval into two events: `(start, +1)` and `(end, −1)`. Sort by time; at equal times, decide whether ends come
before starts (half-open: a meeting ending at 10 frees the room for one starting at 10) or after (closed: both are in use
at time 10). Walk the events keeping a running count; its maximum is the peak overlap. With weights (people, chairs,
bandwidth), add the weight instead of 1.

## Sort key matters

- Sorting by **start** lets you process intervals in the order they begin: merging, covering, scanning for gaps.
- Sorting by **end** is the greedy key for "keep as many as possible": finishing early leaves the most room.

Choosing the wrong key is the most common interval bug: sorting by start for maximum non-overlapping intervals fails on
one long interval that starts first.

> [!tip] Draw it
> Sketch the intervals as bars on a timeline. Overlaps, gaps and nesting become obvious, and you'll see which sort order
> makes a single pass work.

> [!question]- You must remove the fewest meetings so the rest don't overlap. Which sort key?
> End time. Keep the meeting that ends first, then the next that starts after it ends; everything else is removed.

## Key takeaways

- Interval cues: lists of start/end pairs and questions about overlap, union, gaps, peaks, keeping or covering.
- Sort by start to merge and cover; by end to keep the most non-overlapping; use events for peaks.
- Fix the endpoint convention first: half-open overlap is `a < d and c < b`.
- Sweep lines turn intervals into +1/−1 (or weighted) events; tie-break ends before starts for half-open intervals.
