## Intuition

A branch's profit is the department's own profit plus the profits of its two sub-branches. So compute branch totals bottom
up, children before parents, and keep the largest total seen.

## Algorithm

The natural code is a recursive function `total(u) = vals[u] + total(left[u]) + total(right[u])` that also updates a
global best. Because the tree can be a chain of $10^5$ nodes, the reference solution avoids deep recursion:

1. Collect nodes in pre-order with an explicit stack (parents before children).
2. Process them in **reverse** order: every child now comes before its parent, so its total is ready.
3. `total[u] = vals[u] + total[left] + total[right]`; update `best`.

## Why it's correct

Each branch total is computed exactly once from its children's totals, which are complete because children appear after
their parent in pre-order. Every department's branch is compared with `best`, so the maximum over all branches is found.
`best` starts at `LLONG_MIN` so that all-negative trees return the least negative branch rather than 0.

## Complexity

- Time: $O(n)$.
- Space: $O(n)$.

## Common mistakes

Starting `best` at 0. Using `int` for totals: $10^5$ values of $10^9$ reach $10^{14}$. A recursive solution is fine for
balanced trees but may overflow the stack on a $10^5$-node chain; the tests include deep trees of moderate size.

```cpp
long long richestBranch(const vector<int>& vals, const vector<int>& left, const vector<int>& right) {
    int n = vals.size();
    vector<int> order;
    order.reserve(n);
    vector<int> st = {0};
    while (!st.empty()) {
        int u = st.back();
        st.pop_back();
        order.push_back(u);
        if (left[u] != -1) st.push_back(left[u]);
        if (right[u] != -1) st.push_back(right[u]);
    }
    vector<long long> total(n, 0);
    long long best = LLONG_MIN;
    for (int k = n - 1; k >= 0; k--) {
        int u = order[k];
        total[u] = vals[u];
        if (left[u] != -1) total[u] += total[left[u]];
        if (right[u] != -1) total[u] += total[right[u]];
        best = max(best, total[u]);
    }
    return best;
}
```
