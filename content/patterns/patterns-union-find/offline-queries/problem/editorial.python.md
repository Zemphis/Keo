## Intuition

Answering each query with its own search is $O(Q(n + m))$, too slow for $10^5$ queries. But the usable roads for clearance
`L` are a superset of those for any smaller clearance. If we answer queries from the smallest clearance to the largest, the
set of usable roads only grows, which a union-find maintains cheaply.

## Algorithm

1. Sort roads by depth.
2. Sort query indices by clearance.
3. Sweep the queries in that order with a pointer into the roads: before answering a query with clearance `L`, unite every
   road of depth `<= L` not yet added.
4. The answer is whether `from` and `to` share a root; store it at the query's original index.

## Why it's correct

When a query with clearance `L` is answered, the union-find contains exactly the roads of depth at most `L` (all smaller-or-
equal roads were added, and no deeper road has been). Its groups are then exactly the towns mutually reachable for that
truck. Answering in sorted order doesn't affect correctness because each answer depends only on its own clearance.

## Complexity

- Time: $O(m \log m + Q \log Q)$ for sorting, plus nearly linear union-find work.
- Space: $O(n + Q)$.

## Common mistakes

Writing answers in sorted order instead of the original order. Using `<` instead of `<=` (a road exactly as deep as the
clearance is passable). Resetting the union-find for each query, which throws away the work the sweep is meant to share.

```python
def can_travel(n: int, roads: list[list[int]], queries: list[list[int]]) -> list[bool]:
    parent = list(range(n))
    size = [1] * n

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def unite(a: int, b: int) -> None:
        a, b = find(a), find(b)
        if a == b:
            return
        if size[a] < size[b]:
            a, b = b, a
        parent[b] = a
        size[a] += size[b]

    roads = sorted(roads, key=lambda r: r[2])
    answer = [False] * len(queries)
    nxt = 0  # first road not yet added
    for qi in sorted(range(len(queries)), key=lambda q: queries[q][2]):
        a, b, limit = queries[qi]
        while nxt < len(roads) and roads[nxt][2] <= limit:  # roads usable at this clearance
            unite(roads[nxt][0], roads[nxt][1])
            nxt += 1
        answer[qi] = find(a) == find(b)
    return answer
```
