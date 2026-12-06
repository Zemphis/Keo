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

```cpp
vector<bool> canTravel(int n, vector<vector<int>> roads, const vector<vector<int>>& queries) {
    vector<int> parent(n), size(n, 1);
    iota(parent.begin(), parent.end(), 0);
    auto find = [&](int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
        }
        return x;
    };
    auto unite = [&](int a, int b) {
        a = find(a);
        b = find(b);
        if (a == b) return;
        if (size[a] < size[b]) swap(a, b);
        parent[b] = a;
        size[a] += size[b];
    };
    sort(roads.begin(), roads.end(), [](const vector<int>& x, const vector<int>& y) { return x[2] < y[2]; });
    int q = queries.size();
    vector<int> order(q);
    iota(order.begin(), order.end(), 0);
    sort(order.begin(), order.end(), [&](int x, int y) { return queries[x][2] < queries[y][2]; });
    vector<bool> answer(q);
    size_t next = 0;
    for (int qi : order) {
        int limit = queries[qi][2];
        while (next < roads.size() && roads[next][2] <= limit) {
            unite(roads[next][0], roads[next][1]);
            next++;
        }
        answer[qi] = find(queries[qi][0]) == find(queries[qi][1]);
    }
    return answer;
}
```
