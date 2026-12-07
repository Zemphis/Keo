## Intuition

A new cable changes the number of networks by at most one: if its two computers were in different networks, those
networks merge; otherwise nothing changes. Union-find answers "same network?" and performs the merge in nearly constant
time, so keep a running count.

## Algorithm

1. Initialise a DSU over the `n` computers and `networks = n`.
2. For each cable `[a, b]`: find both roots. If they differ, link the smaller tree under the larger and decrement
   `networks`.
3. Append `networks` after every cable.

## Why it's correct

The DSU's groups are always exactly the current networks: initially singletons, and each cable merges the two groups it
touches (or none if they were already one). The count starts at `n` and drops by one precisely when two different
groups merge.

## Complexity

- Time: $O((n + m)\,\alpha(n))$, effectively linear.
- Space: $O(n)$.

## Common mistakes

Decrementing the count for every cable, including repeated cables and self-loops. Linking `c[0]` and `c[1]` directly
instead of their roots, which breaks the structure. Rebuilding with BFS after each cable is $O(m(n + m))$, too slow.

```python
def networks_after_each(n: int, cables: list[list[int]]) -> list[int]:
    parent = list(range(n))
    size = [1] * n

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]  # path halving
            x = parent[x]
        return x

    networks = n
    result = []
    for a, b in cables:
        a, b = find(a), find(b)
        if a != b:  # two networks merge into one
            if size[a] < size[b]:
                a, b = b, a
            parent[b] = a
            size[a] += size[b]
            networks -= 1
        result.append(networks)
    return result
```
