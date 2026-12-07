## Intuition

With unlimited crews, each task starts exactly when its slowest prerequisite finishes. Computing that requires knowing all
prerequisites' finish times first, which is what a topological order provides. The answer is the latest finish time: the
length of the longest chain of dependent tasks.

## Algorithm

1. Build edges `a → b` and in-degrees; queue tasks with in-degree 0 (they start at hour 0).
2. Pop a task `u`: its finish is `start[u] + durations[u]`. Update the overall maximum. For each dependent `v`, raise
   `start[v]` to at least that finish, and queue `v` when its in-degree reaches 0.
3. If every task was processed, return the maximum finish; otherwise the dependencies contain a cycle, return `-1`.

## Why it's correct

When a task becomes ready, all its prerequisites have been processed and each has raised `start[v]` to its finish time, so
`start[v]` is the maximum of their finish times: its true earliest start. By induction every task's finish is correct, and the
last task to finish determines when everything is done. Tasks on a cycle are never processed, which the count detects.

## Complexity

- Time: $O(n + m)$.
- Space: $O(n + m)$.

## Common mistakes

Adding up all durations (that's the time with a single crew). Taking the finish of the last task popped rather than the maximum finish over all tasks (independent tasks can end
later than the last one processed).

```python
from collections import deque


def launch_time(durations: list[int], deps: list[list[int]]) -> int:
    n = len(durations)
    after = [[] for _ in range(n)]
    indeg = [0] * n
    for a, b in deps:
        after[a].append(b)
        indeg[b] += 1
    ready = deque(t for t in range(n) if indeg[t] == 0)
    start = [0] * n  # earliest start, final once a task becomes ready
    last_finish = processed = 0
    while ready:
        u = ready.popleft()
        processed += 1
        finish = start[u] + durations[u]
        last_finish = max(last_finish, finish)
        for v in after[u]:
            start[v] = max(start[v], finish)  # v waits for its slowest prerequisite
            indeg[v] -= 1
            if indeg[v] == 0:
                ready.append(v)
    return last_finish if processed == n else -1
```
