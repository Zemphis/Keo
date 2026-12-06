## Intuition

With unlimited crews, each task starts exactly when its slowest prerequisite finishes. Computing that requires knowing all
prerequisites' finish times first, which is what a topological order provides. The answer is the latest finish time: the
length of the longest chain of dependent tasks.

## Algorithm

1. Build edges `a → b` and in-degrees; queue tasks with in-degree 0 (they start at hour 0).
2. Pop a task `u`: its finish is `start[u] + durations[u]`. Update the overall maximum. For each dependent `v`, raise
   `start[v]` to at least that finish, and queue `v` when its in-degree reaches 0.
3. If every task was processed, return the maximum finish; otherwise the dependencies contain a cycle, return `-1`.

## Why it's correct

When a task becomes ready, all its prerequisites have been processed and each has raised `start[v]` to its finish time, so
`start[v]` is the maximum of their finish times: its true earliest start. By induction every task's finish is correct, and the
last task to finish determines when everything is done. Tasks on a cycle are never processed, which the count detects.

## Complexity

- Time: $O(n + m)$.
- Space: $O(n + m)$.

## Common mistakes

Adding up all durations (that's the time with a single crew). Using `int`: a chain of $10^5$ tasks of $10^9$ hours needs
$10^{14}$. Taking the finish of the last task popped rather than the maximum finish over all tasks (independent tasks can end
later than the last one processed).

```cpp
long long launchTime(const vector<int>& durations, const vector<vector<int>>& deps) {
    int n = durations.size();
    vector<vector<int>> after(n);
    vector<int> indeg(n, 0);
    for (const auto& e : deps) {
        after[e[0]].push_back(e[1]);
        indeg[e[1]]++;
    }
    queue<int> ready;
    for (int t = 0; t < n; t++)
        if (indeg[t] == 0) ready.push(t);
    vector<long long> start(n, 0);
    long long lastFinish = 0;
    int processed = 0;
    while (!ready.empty()) {
        int u = ready.front();
        ready.pop();
        processed++;
        long long finish = start[u] + durations[u];
        lastFinish = max(lastFinish, finish);
        for (int v : after[u]) {
            start[v] = max(start[v], finish);
            if (--indeg[v] == 0) ready.push(v);
        }
    }
    return processed == n ? lastFinish : -1;
}
```
