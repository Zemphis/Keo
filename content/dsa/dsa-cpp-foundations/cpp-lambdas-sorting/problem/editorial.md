## Intuition

Sorting the names alone would lose track of which score belongs to which name. Instead, sort the **indexes** `0..n-1`: the
comparator can look up both the score and the name for each index, and the result tells us the order to output names in.

## Algorithm

1. Fill `order` with `0, 1, ..., n - 1`.
2. Sort it with a lambda that captures `names` and `scores` by reference: index `a` comes before `b` if `scores[a] > scores[b]`, or
   if the scores are equal and `names[a] < names[b]`.
3. Output `names[i]` for each `i` in `order`.

## Why it's correct

The comparator puts higher scores first and breaks ties alphabetically, exactly the leaderboard rule, and it returns `false` for
an index compared with itself, so it's a valid strict ordering. Since names are distinct, no two players are tied on both keys,
so the order is fully determined.

## Complexity

- Time: $O(n \log n)$ comparisons, each comparing at most two short names.
- Space: $O(n)$ for the indexes and the result.

## Common mistakes

Sorting `names` and `scores` separately (they no longer line up). Using `>=` in the comparator. Capturing by value (`[=]`), which
copies both vectors into the lambda: correct, but wasteful.

An equally good approach is to build a `vector<pair<int, string>>` of `(-score, name)` and sort it with the default `<`, since
pairs compare by the first element and then the second.

```cpp
vector<string> rankPlayers(const vector<string>& names, const vector<int>& scores) {
    int n = names.size();
    vector<int> order(n);
    for (int i = 0; i < n; i++) order[i] = i;
    sort(order.begin(), order.end(), [&](int a, int b) {
        if (scores[a] != scores[b]) return scores[a] > scores[b];
        return names[a] < names[b];
    });
    vector<string> ranked;
    for (int i : order) ranked.push_back(names[i]);
    return ranked;
}
```
