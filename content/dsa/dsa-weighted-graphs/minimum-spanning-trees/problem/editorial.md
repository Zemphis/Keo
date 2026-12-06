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

Using `int` for the total: $10^5$ cables at $10^9$ each overflow. Returning the total without checking connectivity.
Confusing this with shortest paths: the MST minimises the sum of all cables, not the route between two sites.

```cpp
int findRoot(vector<int>& parent, int x) {
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
    }
    return x;
}

long long cheapestNetwork(int n, vector<vector<int>> links) {
    sort(links.begin(), links.end(), [](const vector<int>& a, const vector<int>& b) { return a[2] < b[2]; });
    vector<int> parent(n), size(n, 1);
    iota(parent.begin(), parent.end(), 0);
    long long total = 0;
    int used = 0;
    for (const auto& l : links) {
        int a = findRoot(parent, l[0]), b = findRoot(parent, l[1]);
        if (a == b) continue;
        if (size[a] < size[b]) swap(a, b);
        parent[b] = a;
        size[a] += size[b];
        total += l[2];
        if (++used == n - 1) break;
    }
    return used == n - 1 ? total : -1;
}
```
