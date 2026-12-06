## Intuition

In the first semester you can take exactly the courses with no prerequisites. Once those are done, any course whose
prerequisites were all among them becomes available, and so on. That is Kahn's topological sort, processed in
**rounds**: each round is one semester, and taking everything available as early as possible is optimal.

## Algorithm

1. Build adjacency lists `a → b` and in-degrees.
2. The first round is every course with in-degree 0.
3. For each round: count it, mark its courses taken, and decrement the in-degree of every course they unlock; those that
   reach 0 form the next round.
4. If every course was taken, return the number of rounds; otherwise there is a cycle, return `-1`.

## Why it's correct

A course in round `r` has a prerequisite chain of `r` courses ending in it (each round's courses were unlocked by the
previous round), and any schedule needs at least one semester per course on a chain. Conversely, the rounds are a valid
schedule. So the number of rounds is both achievable and a lower bound. Courses on or after a cycle never reach in-degree
0, so `taken < n` exactly when the plan is impossible.

## Complexity

- Time: $O(n + m)$ for $m$ prerequisite pairs.
- Space: $O(n + m)$.

## Common mistakes

Using a single queue without separating rounds counts courses instead of semesters. A self-prerequisite `[c, c]` gives
course `c` an in-degree that can never drop, which the `taken == n` check handles.

```cpp
int minSemesters(int n, const vector<vector<int>>& prereqs) {
    vector<vector<int>> adj(n);
    vector<int> indeg(n, 0);
    for (const auto& p : prereqs) {
        adj[p[0]].push_back(p[1]);
        indeg[p[1]]++;
    }
    vector<int> current;
    for (int c = 0; c < n; c++)
        if (indeg[c] == 0) current.push_back(c);
    int semesters = 0, taken = 0;
    while (!current.empty()) {
        semesters++;
        taken += current.size();
        vector<int> next;
        for (int u : current)
            for (int v : adj[u])
                if (--indeg[v] == 0) next.push_back(v);
        current.swap(next);
    }
    return taken == n ? semesters : -1;
}
```
