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

```cpp
int studyCircles(int n, const vector<vector<int>>& pairs) {
    vector<int> parent(n), size(n, 1);
    iota(parent.begin(), parent.end(), 0);
    auto find = [&](int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
        }
        return x;
    };
    int circles = n;
    for (const auto& p : pairs) {
        int a = find(p[0]), b = find(p[1]);
        if (a == b) continue;
        if (size[a] < size[b]) swap(a, b);
        parent[b] = a;
        size[a] += size[b];
        circles--;
    }
    return circles;
}
```
