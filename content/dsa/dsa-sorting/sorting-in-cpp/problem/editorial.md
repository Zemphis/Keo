## Intuition

The ranking is a sort with a three-level key. Because the data sits in three parallel vectors, sort a vector of
indices and let the comparator read all three.

## Algorithm

1. Fill `idx` with `0 .. n-1`.
2. Sort `idx` with a comparator that compares scores (descending), then ages (ascending), then names (ascending),
   falling through to the next key only on a tie.
3. Output `names[idx[0]], names[idx[1]], ...`.

## Why it's correct

The comparator returns `true` exactly when player `i` must rank before player `j` under the rules, and `false` when they
are completely equal, so it is a valid strict ordering. Players equal on every key have identical names, so their
relative order doesn't affect the output.

## Complexity

- Time: $O(n \log n)$ comparisons, each $O(L)$ for names of length up to $L = 10$.
- Space: $O(n)$ for the indices and the result.

## Common mistakes

Writing `scores[i] >= scores[j]`, which breaks the strict-ordering rule and can crash on many ties. Getting a direction
backwards: ages ascend while scores descend.

```cpp
vector<string> rankPlayers(const vector<string>& names, const vector<int>& scores, const vector<int>& ages) {
    int n = names.size();
    vector<int> idx(n);
    iota(idx.begin(), idx.end(), 0);
    sort(idx.begin(), idx.end(), [&](int i, int j) {
        if (scores[i] != scores[j]) return scores[i] > scores[j];
        if (ages[i] != ages[j]) return ages[i] < ages[j];
        return names[i] < names[j];
    });
    vector<string> result;
    result.reserve(n);
    for (int i : idx) result.push_back(names[i]);
    return result;
}
```
