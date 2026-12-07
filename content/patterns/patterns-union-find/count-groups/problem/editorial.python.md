## Intuition

Study circles are connected components. Start with `n` singleton circles; a pair of students from different circles merges
them, reducing the count by one, while a pair inside one circle changes nothing. Union-find tells the two cases apart.

## Algorithm

1. Initialise union-find with `n` elements and `circles = n`.
2. For each pair, find both roots; if they differ, unite them and decrement `circles`.
3. Return `circles`.

## Why it's correct

Union-find's sets are always exactly the circles formed by the pairs processed so far. The count starts at `n` and drops by
one precisely when two different circles merge, so it always equals the number of circles.

## Complexity

- Time: nearly $O(n + m)$ with path compression and union by size.
- Space: $O(n)$.

## Common mistakes

Decrementing for every pair, including repeats and self-pairs. Counting distinct students mentioned in pairs (students in no
pair still form their own circles). Uniting `p[0]` and `p[1]` directly instead of their roots.

```python
def study_circles(n: int, pairs: list[list[int]]) -> int:
    parent = list(range(n))
    size = [1] * n

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]  # path halving
            x = parent[x]
        return x

    circles = n
    for a, b in pairs:
        a, b = find(a), find(b)
        if a == b:  # already in the same circle
            continue
        if size[a] < size[b]:
            a, b = b, a
        parent[b] = a
        size[a] += size[b]
        circles -= 1  # two circles merged
    return circles
```
