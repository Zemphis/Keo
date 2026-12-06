## Intuition

The answer has one entry per depth, and breadth-first search visits the tree exactly one depth at a time. Process the
queue in rounds of `q.size()` nodes; each round is one depth, so track its minimum and maximum.

## Algorithm

1. If the tree is empty, return `[]`.
2. Push node 0. While the queue isn't empty:
   - let `width = q.size()`; initialise `lo` and `hi` to the front node's value;
   - pop `width` nodes, updating `lo` and `hi`, and push their children;
   - append `hi - lo`.

A DFS that passes the depth down and keeps `minAt[depth]` and `maxAt[depth]` works equally well.

## Why it's correct

At the start of each round the queue holds exactly the nodes of one depth: initially just the root, and each round
replaces the nodes of depth `d` with their children, which are exactly the nodes of depth `d + 1`. So each round's
min and max are the min and max of that depth.

## Complexity

- Time: $O(n)$: each node is pushed and popped once.
- Space: $O(n)$ for the queue in the worst case (a wide level).

## Common mistakes

Forgetting the empty tree (reading `vals[0]` crashes). Mixing levels by not fixing `width` before the inner loop.
Initialising `lo` to 0 and `hi` to 0 instead of the first node's value, which is wrong when all scores at a depth are
positive or all negative.

```cpp
vector<int> levelSpread(const vector<int>& vals, const vector<int>& left, const vector<int>& right) {
    vector<int> result;
    if (vals.empty()) return result;
    queue<int> q;
    q.push(0);
    while (!q.empty()) {
        int width = q.size();
        int lo = vals[q.front()], hi = lo;
        for (int i = 0; i < width; i++) {
            int u = q.front();
            q.pop();
            lo = min(lo, vals[u]);
            hi = max(hi, vals[u]);
            if (left[u] != -1) q.push(left[u]);
            if (right[u] != -1) q.push(right[u]);
        }
        result.push_back(hi - lo);
    }
    return result;
}
```
