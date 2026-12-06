## Intuition

Connectivity only improves as cables are added, and the grid is complete exactly when all villages form one group. Track
the number of groups with union-find while laying cables in order, and stop the first time it reaches one.

## Algorithm

1. If `n == 1`, return 0.
2. Union-find over the villages with `groups = n`.
3. For each cable in order: if its villages are in different groups, unite them and decrement `groups`; if `groups` becomes
   1, return the number of cables laid, `i + 1`.
4. If the loop ends, return `-1`.

## Why it's correct

After processing the first `i + 1` cables, union-find's groups are exactly the connected groups of villages, and `groups`
counts them. The count never increases, so the first time it equals 1 is the first moment everything is connected.

## Complexity

- Time: nearly $O(n + m)$.
- Space: $O(n)$.

## Common mistakes

Returning a 0-based index instead of the number of cables. Forgetting `n == 1`. Re-running BFS after every cable, which is
too slow for $2 \times 10^5$ cables.

```cpp
int cablesNeeded(int n, const vector<vector<int>>& cables) {
    if (n == 1) return 0;
    vector<int> parent(n), size(n, 1);
    iota(parent.begin(), parent.end(), 0);
    auto find = [&](int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
        }
        return x;
    };
    int groups = n;
    for (int i = 0; i < (int)cables.size(); i++) {
        int a = find(cables[i][0]), b = find(cables[i][1]);
        if (a == b) continue;
        if (size[a] < size[b]) swap(a, b);
        parent[b] = a;
        size[a] += size[b];
        if (--groups == 1) return i + 1;
    }
    return -1;
}
```
