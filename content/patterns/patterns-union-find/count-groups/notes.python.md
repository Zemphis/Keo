---
id: count-groups
version: 1
---

# Counting groups

"How many separate groups are there?" (friend circles, network clusters, connected regions) is the most direct use of
union-find. Start with every element in its own group, merge along each connection, and count how many merges actually
happened.

## Counting by merges

Every element starts alone, so there are `n` groups. A connection between two elements in **different** groups merges them
into one: one fewer group. A connection inside an existing group changes nothing. So:

$$\text{groups} = n - (\text{number of successful unions}).$$

```python
def count_groups(n: int, links: list[list[int]]) -> int:
    parent, sz = list(range(n)), [1] * n

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    groups = n
    for u, v in links:
        a, b = find(u), find(v)
        if a == b:
            continue                            # already together
        if sz[a] < sz[b]:
            a, b = b, a
        parent[b] = a
        sz[a] += sz[b]
        groups -= 1
    return groups
```

Self-links (`[3, 3]`) and repeated links are handled automatically: both endpoints already share a root.

## Counting roots instead

Alternatively, after all unions, count the elements that are their own root (`find(i) == i`). Each group has exactly one
root, so the count is the number of groups. The running counter is usually simpler and also gives the count **after each
link**.

## Group sizes

With union by size, `sz[find(x)]` is the size of `x`'s group. "Size of the largest group" or "how many people are in
Alice's circle" come for free.

## Cost

Nearly $O(1)$ amortized per operation with path compression and union by size, so $O(n + m)$ in practice for $m$ links,
plus $O(n)$ memory.

> [!question]- 6 people with links 0-1, 2-3, 1-0, 4-4. How many groups?
> 4: {0, 1}, {2, 3}, {4} and {5}. The repeated link and the self-link merge nothing.

## Key takeaways

- groups = n − successful unions; decrement only when the roots differ.
- Self-links and repeats need no special handling.
- Counting roots at the end is an equivalent alternative.
- `sz[find(x)]` gives group sizes when using union by size.
