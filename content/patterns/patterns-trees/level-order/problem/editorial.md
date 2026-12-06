## Intuition

Cousins live on the same level. Among the `c` people on a level there are $\binom{c}{2}$ pairs; the ones that aren't
cousins are exactly the sibling pairs, and a sibling pair exists for every parent with two children. So process the tree
level by level and count.

## Algorithm

BFS by levels. For each level:

1. Add `c * (c - 1) / 2` for its `c` nodes.
2. While building the next level, count the parents on this level that have two children; each creates one sibling pair on
   the next level, so subtract that count (it will be included in the next level's $\binom{c}{2}$).

## Why it's correct

Every pair of same-level nodes is counted once by $\binom{c}{2}$. A pair is not a cousin pair exactly when the two share a
parent, and each parent with two children contributes exactly one such pair, subtracted once. The root's level has no
sibling pairs, and subtracting the sibling pairs of level `d + 1` while processing level `d` keeps the bookkeeping aligned.

## Complexity

- Time: $O(n)$.
- Space: $O(n)$ for the levels.

## Common mistakes

Comparing every pair on each level, which is $O(n^2)$ for a wide tree. Forgetting the empty tree. Using `int`: a level of
$5 \times 10^4$ nodes has over $10^9$ pairs.

```cpp
long long countCousinPairs(const vector<int>& vals, const vector<int>& left, const vector<int>& right) {
    if (vals.empty()) return 0;
    long long pairs = 0;
    vector<int> level = {0};
    while (!level.empty()) {
        long long c = level.size();
        pairs += c * (c - 1) / 2;
        vector<int> next;
        long long siblingPairs = 0;
        for (int u : level) {
            if (left[u] != -1) next.push_back(left[u]);
            if (right[u] != -1) next.push_back(right[u]);
            if (left[u] != -1 && right[u] != -1) siblingPairs++;
        }
        pairs -= siblingPairs;
        level.swap(next);
    }
    return pairs;
}
```
