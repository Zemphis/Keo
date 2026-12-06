## Intuition

A trail in a tree climbs to a highest clearing and then descends, so it bends at exactly one node. For each node `u`,
compute `down[u]`, the longest zigzag trail that starts at `u` and only goes downward. The longest trail bending at `u` joins
`u` with the best downward trails of its children, but only through children whose parity differs from `u`'s.

## Algorithm

1. Process nodes children-first (iterative post-order, since the tree can be a chain).
2. For node `u`: a child contributes `down[child]` if its marker has the opposite parity, otherwise 0. Let the two
   contributions be `a` and `b`.
3. `down[u] = 1 + max(a, b)` and `best = max(best, 1 + a + b)`.

## Why it's correct

Any zigzag trail has a unique highest node `u` (closest to the entrance). It consists of `u` plus at most one downward
zigzag trail into each child's subtree, each starting at a child of opposite parity. The longest such downward trails have
lengths `down[child]`, so the longest trail with highest node `u` has `1 + a + b` nodes. Taking the maximum over all `u`
covers every trail. Children of equal parity contribute 0 to `u`, but their own trails were already counted when they were
processed.

## Complexity

- Time: $O(n)$.
- Space: $O(n)$.

## Common mistakes

Computing parity with `vals[u] % 2` directly: in C++, `-3 % 2` is `-1`, which differs from `1`, so an odd negative value
would look like a third parity. Skipping the recursion into a child whose parity matches (a long trail may live entirely
inside its subtree). Returning the bending trail to the parent, which would create a fork.

```cpp
int longestZigzag(const vector<int>& vals, const vector<int>& left, const vector<int>& right) {
    int n = vals.size();
    auto parity = [&](int u) { return ((vals[u] % 2) + 2) % 2; };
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
    vector<int> down(n, 1);
    int best = 1;
    for (int k = n - 1; k >= 0; k--) {
        int u = order[k];
        int a = 0, b = 0;
        if (left[u] != -1 && parity(left[u]) != parity(u)) a = down[left[u]];
        if (right[u] != -1 && parity(right[u]) != parity(u)) b = down[right[u]];
        down[u] = 1 + max(a, b);
        best = max(best, 1 + a + b);
    }
    return best;
}
```
