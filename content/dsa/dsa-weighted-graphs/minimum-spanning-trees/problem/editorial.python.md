## Intuition

The cheapest set of cables that connects every site is a minimum spanning tree. Kruskal's algorithm builds it greedily:
take cables from cheapest to most expensive, keeping each one that connects two groups not yet linked.

## Algorithm

1. Sort the links by cost.
2. Union-find over the sites. For each link, if its endpoints have different roots, unite them and add its cost.
3. If `n - 1` links were accepted, return the total; otherwise the sites can't all be connected, return `-1`.

## Why it's correct

When a link is accepted, it is the cheapest link joining its two groups to anything outside them (every cheaper link was
already considered and either accepted inside a group or rejected as a cycle). By the cut property, the cheapest link
crossing a cut belongs to some MST, so every accepted link is safe. Rejected links connect sites already connected and
would only add cost. A spanning tree has exactly `n - 1` links, so fewer means some site is unreachable.

## Complexity

- Time: $O(m \log m)$ for sorting $m$ links.
- Space: $O(n)$ for union-find (plus the sorted copy).

## Common mistakes

Returning the total without checking connectivity.
Confusing this with shortest paths: the MST minimises the sum of all cables, not the route between two sites.

```python
def cheapest_network(n: int, links: list[list[int]]) -> int:
    parent = list(range(n))
    size = [1] * n

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    total = used = 0
    for a, b, cost in sorted(links, key=lambda l: l[2]):
        a, b = find(a), find(b)
        if a == b:  # already connected: this cable would close a cycle
            continue
        if size[a] < size[b]:
            a, b = b, a
        parent[b] = a
        size[a] += size[b]
        total += cost
        used += 1
        if used == n - 1:  # spanning tree complete
            break
    return total if used == n - 1 else -1
```
