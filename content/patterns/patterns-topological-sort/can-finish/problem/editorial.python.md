## Intuition

Every step can be completed exactly when the rules contain no cycle: a cycle of steps each waiting for the next can never
start, and without one there is always a step whose prerequisites are done. Kahn's algorithm runs steps as they become
ready and counts them.

## Algorithm

1. Build edges `a → b` and in-degrees.
2. Queue every step with in-degree 0.
3. Pop a step, count it, and decrement its successors' in-degrees, queuing any that reach 0.
4. Return whether all `n` steps were counted.

## Why it's correct

A step is counted only after all its prerequisites, so the counted steps form a valid partial order. If a cycle exists, no
step on it ever reaches in-degree 0 (each waits for its predecessor on the cycle), so the count falls short. If no cycle
exists, the remaining graph always has a step with in-degree 0, so the process only stops when every step is counted.

## Complexity

- Time: $O(n + m)$ for $m$ rules.
- Space: $O(n + m)$.

## Common mistakes

Building edges in the wrong direction (it doesn't change this yes/no answer, but it would reverse any order you print).
Special-casing self-rules or duplicates (unnecessary). Recursive DFS on a chain of $10^5$ steps hits Python's recursion limit.

```python
from collections import deque


def can_run_all(n: int, rules: list[list[int]]) -> bool:
    after = [[] for _ in range(n)]
    indeg = [0] * n
    for a, b in rules:
        after[a].append(b)  # a must run before b
        indeg[b] += 1
    ready = deque(s for s in range(n) if indeg[s] == 0)
    ran = 0
    while ready:
        s = ready.popleft()
        ran += 1
        for t in after[s]:
            indeg[t] -= 1
            if indeg[t] == 0:
                ready.append(t)
    return ran == n  # steps on or behind a cycle never become ready
```
