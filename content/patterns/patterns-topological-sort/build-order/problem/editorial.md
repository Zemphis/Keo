## Intuition

The robot is running Kahn's algorithm with a tie rule: among parts whose prerequisites are all installed, pick the smallest.
A min-heap of available parts implements exactly that.

## Algorithm

1. Build edges `a → b` and in-degrees.
2. Push every part with in-degree 0 into a min-heap.
3. Repeatedly pop the smallest part, append it to the order, and decrement the in-degrees of the parts that need it;
   push those that reach 0.
4. If the order has fewer than `n` parts, return an empty list.

## Why it's correct

The heap always contains exactly the parts that are installable right now, so each appended part respects every rule, and
the robot's choice (the smallest installable part) is what the heap returns. Parts on a cycle never become installable, so a
short order signals an impossible rule set.

## Complexity

- Time: $O((n + m) \log n)$ for $m$ rules.
- Space: $O(n + m)$.

## Common mistakes

Using a plain queue, which produces a valid order but not the robot's order. Sorting the final order, which can violate
rules. Returning the partial order when a cycle exists.

```cpp
vector<int> assemblyOrder(int n, const vector<vector<int>>& rules) {
    vector<vector<int>> after(n);
    vector<int> indeg(n, 0);
    for (const auto& r : rules) {
        after[r[0]].push_back(r[1]);
        indeg[r[1]]++;
    }
    priority_queue<int, vector<int>, greater<int>> ready;
    for (int p = 0; p < n; p++)
        if (indeg[p] == 0) ready.push(p);
    vector<int> order;
    order.reserve(n);
    while (!ready.empty()) {
        int p = ready.top();
        ready.pop();
        order.push_back(p);
        for (int q : after[p])
            if (--indeg[q] == 0) ready.push(q);
    }
    if ((int)order.size() < n) return {};
    return order;
}
```
