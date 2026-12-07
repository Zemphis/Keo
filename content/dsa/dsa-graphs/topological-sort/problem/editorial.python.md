## Intuition

In the first semester you can take exactly the courses with no prerequisites. Once those are done, any course whose
prerequisites were all among them becomes available, and so on. That is Kahn's topological sort, processed in
**rounds**: each round is one semester, and taking everything available as early as possible is optimal.

## Algorithm

1. Build adjacency lists `a → b` and in-degrees.
2. The first round is every course with in-degree 0.
3. For each round: count it, mark its courses taken, and decrement the in-degree of every course they unlock; those that
   reach 0 form the next round.
4. If every course was taken, return the number of rounds; otherwise there is a cycle, return `-1`.

## Why it's correct

A course in round `r` has a prerequisite chain of `r` courses ending in it (each round's courses were unlocked by the
previous round), and any schedule needs at least one semester per course on a chain. Conversely, the rounds are a valid
schedule. So the number of rounds is both achievable and a lower bound. Courses on or after a cycle never reach in-degree
0, so `taken < n` exactly when the plan is impossible.

## Complexity

- Time: $O(n + m)$ for $m$ prerequisite pairs.
- Space: $O(n + m)$.

## Common mistakes

Using a single queue without separating rounds counts courses instead of semesters. A self-prerequisite `[c, c]` gives
course `c` an in-degree that can never drop, which the `taken == n` check handles.

```python
def min_semesters(n: int, prereqs: list[list[int]]) -> int:
    adj = [[] for _ in range(n)]
    indeg = [0] * n
    for before, after in prereqs:
        adj[before].append(after)
        indeg[after] += 1
    current = [c for c in range(n) if indeg[c] == 0]
    semesters = taken = 0
    while current:  # one iteration = one semester
        semesters += 1
        taken += len(current)
        nxt = []
        for u in current:
            for v in adj[u]:
                indeg[v] -= 1
                if indeg[v] == 0:  # all prerequisites now done
                    nxt.append(v)
        current = nxt
    return semesters if taken == n else -1
```
