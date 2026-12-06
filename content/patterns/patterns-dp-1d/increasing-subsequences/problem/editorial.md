## Intuition

Turning a box only swaps its sides, so describe each box by (short side, long side). If one box fits in another in any
orientation, it also fits with both written this way. Now a chain needs both coordinates to strictly increase: sort by the
short side, and the chain becomes a strictly increasing subsequence of long sides, with one subtlety for equal short sides.

## Algorithm

1. Normalise every box to `(min, max)`.
2. Sort by short side ascending; for equal short sides, by long side **descending**.
3. Compute the longest strictly increasing subsequence of the long sides with the tails method (`lower_bound`, replace or
   append).

## Why it's correct

After sorting, any chain of nested boxes appears in the sorted order with strictly increasing long sides, so its length is at
most the LIS. Conversely, take an increasing subsequence of long sides: two of its boxes can't have equal short sides,
because equal short sides are sorted with decreasing long sides, which can't increase. So their short sides strictly increase
too, and the subsequence is a valid chain. Hence the LIS length equals the longest chain.

The normalisation is safe: if `(a, b)` fits in `(c, d)` in some orientation, then `min(a, b) < min(c, d)` and
`max(a, b) < max(c, d)` both hold.

## Complexity

- Time: $O(n \log n)$.
- Space: $O(n)$.

## Common mistakes

Sorting equal short sides by long side ascending, which chains boxes of equal width. Using `upper_bound`, which allows equal
long sides (boxes must be strictly smaller). Forgetting to normalise rotations. An $O(n^2)$ DP is correct but too slow for
$10^5$ boxes.

```cpp
int longestNesting(vector<vector<int>> boxes) {
    for (auto& b : boxes)
        if (b[0] > b[1]) swap(b[0], b[1]);
    sort(boxes.begin(), boxes.end(), [](const vector<int>& p, const vector<int>& q) {
        return p[0] != q[0] ? p[0] < q[0] : p[1] > q[1];
    });
    vector<int> tails;
    for (const auto& b : boxes) {
        auto it = lower_bound(tails.begin(), tails.end(), b[1]);
        if (it == tails.end()) tails.push_back(b[1]);
        else *it = b[1];
    }
    return tails.size();
}
```
