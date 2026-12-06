## Intuition

The k-th smallest is the k-th element of the merged list. We don't need the whole merge: a k-way merge with a min-heap
produces elements in sorted order one at a time, so stop after k of them.

## Algorithm

1. Push `(shards[s][0], s, 0)` for every non-empty shard.
2. Pop `k` times. After popping `(v, s, i)`, push `(shards[s][i + 1], s, i + 1)` if that element exists.
3. The value of the k-th pop is the answer.

## Why it's correct

Invariant: the heap holds, for every shard with unused elements, its smallest unused element. The smallest unused element
overall is one of these, so each pop returns the next element of the merged order, and refilling from the same shard
restores the invariant. After `k` pops we have produced the `k` smallest elements, the last of which is the answer.

## Complexity

- Time: $O(m \log m + k \log m)$ for $m$ shards: building the heap and `k` pops.
- Space: $O(m)$.

## Common mistakes

Pushing `shards[s][0]` for empty shards (out of bounds). Flattening and sorting everything works but costs
$O(N \log N)$. Counting distinct values instead of all scores: duplicates count (example 2).

```cpp
int kthAcrossShards(const vector<vector<int>>& shards, int k) {
    using T = tuple<int, int, int>;
    priority_queue<T, vector<T>, greater<T>> heads;
    for (int s = 0; s < (int)shards.size(); s++)
        if (!shards[s].empty()) heads.push({shards[s][0], s, 0});
    int value = 0;
    for (int popped = 0; popped < k; popped++) {
        auto [v, s, i] = heads.top();
        heads.pop();
        value = v;
        if (i + 1 < (int)shards[s].size()) heads.push({shards[s][i + 1], s, i + 1});
    }
    return value;
}
```
