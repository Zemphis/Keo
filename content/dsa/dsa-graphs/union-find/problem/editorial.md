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

```cpp
int findRoot(vector<int>& parent, int x) {
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
    }
    return x;
}

vector<int> networksAfterEach(int n, const vector<vector<int>>& cables) {
    vector<int> parent(n), size(n, 1);
    iota(parent.begin(), parent.end(), 0);
    int networks = n;
    vector<int> result;
    for (const auto& c : cables) {
        int a = findRoot(parent, c[0]), b = findRoot(parent, c[1]);
        if (a != b) {
            if (size[a] < size[b]) swap(a, b);
            parent[b] = a;
            size[a] += size[b];
            networks--;
        }
        result.push_back(networks);
    }
    return result;
}
```
