---
id: heap-greedy
version: 1
---

# Greedy with a heap

Plain greedy commits to each choice forever. A stronger version walks through the items in one natural order (by time,
position or deadline) and keeps its choices **revisable**: the choices made so far sit in a heap, and whenever a constraint is
violated or a resource is needed, the heap gives up its worst (or best) element in $O(\log n)$. The result is often the
optimal answer in $O(n \log n)$, where DP would be far too slow.

## Shape 1: "drop the worst so far"

Choose as many tasks as possible, each with a duration and a deadline, doing them one at a time.

1. Sort tasks by deadline.
2. Take each task: add its duration to the running time and push the duration onto a **max-heap** (with `heapq`, push `-dur`, since it only offers a min-heap).
3. If the running time now exceeds this task's deadline, pop the **longest** task so far and subtract its duration.

```python
import heapq

taken = []                               # negated durations: the longest is at taken[0]
time = 0
for deadline, dur in tasks_by_deadline:
    time += dur
    heapq.heappush(taken, -dur)
    if time > deadline:                  # too late: give up the longest task so far
        time += heapq.heappop(taken)     # adds back a negative, i.e. subtracts the longest
answer = len(taken)
```

Dropping the longest task removes one task (the count drops by exactly one, back to what it was) while freeing the most time
for the future, which is never worse than dropping any other.

## Shape 2: "take the best when forced"

Reach a target with the fewest refuels, passing stations along the way. Drive as far as the fuel allows, pushing every station
you pass onto a max-heap of fuel amounts (negated in `heapq`); when you can't go on, take the **largest** fuel you passed (as if you'd stopped there),
counting one stop. If the heap is empty, the target is unreachable.

Both shapes postpone a decision until it's forced, then make the choice that keeps the most options open.

## Why sort first?

The heap only answers "best among what's been seen". The sort ensures that, at each moment, the items seen are exactly the ones
that are allowed: tasks with earlier deadlines, or stations already passed.

## Cost

$O(n \log n)$: one sort and one heap operation per item.

> [!question]- Tasks (duration, deadline): (4, 4), (1, 2), (1, 3). How many can be done? 2. By deadline: (1, 2), (1, 3), (4, 4). After all three the time is 6 > 4, so the longest (4) is dropped.

## Key takeaways

- Walk items in their natural order; keep chosen items in a heap so a choice can be revised.
- Over a limit: drop the worst so far (e.g. longest duration). Out of resources: take the best seen so far.
- Sorting makes "seen so far" equal "allowed so far".
- O(n log n) total.
