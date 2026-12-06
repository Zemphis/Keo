## Intuition

Counting colours in every piece is $O(n^2)$. Instead use prefix counts: the piece covering positions `i+1..j` contains
`a_j - a_i` beads of colour a, and similarly for b and c. It is balanced when these three numbers are equal, that is when

$$a_j - b_j = a_i - b_i \quad\text{and}\quad b_j - c_j = b_i - c_i.$$

So each prefix has a **state**, the pair of differences, and balanced pieces are exactly pairs of prefixes with the same
state.

## Algorithm

1. Walk the string, updating the three counts.
2. Compute the state `(a - b, b - c)` and pack it into one `long long` key (or use `map<pair<int,int>, int>`).
3. If the state was seen before at prefix index `i`, the piece `(i, j]` is balanced; update the best length with `j - i`.
   Otherwise record `j` as the state's first index.
4. Seed state `(0, 0)` at index 0 so pieces starting at the first bead count.

## Why it's correct

Equal states at `i < j` imply equal colour counts in the piece between them, by the equations above, and conversely. For
each end `j`, the longest balanced piece starts at the earliest prefix with the same state, which is exactly what the map
stores. Pieces are non-empty because `i < j`.

## Complexity

- Time: $O(n)$ on average.
- Space: $O(n)$ for the map.

## Common mistakes

Using a single difference (say `a - b`), which ignores c entirely. Overwriting the stored index on every occurrence, which
finds the **shortest** pieces instead of the longest. Packing the pair without an offset, so negative differences collide
with positive ones.

```cpp
int longestEvenRun(const string& beads) {
    auto pack = [](long long x, long long y) { return (x + 200000) * 400001 + (y + 200000); };
    unordered_map<long long, int> first;
    int a = 0, b = 0, c = 0, best = 0;
    first[pack(0, 0)] = 0;
    for (int j = 1; j <= (int)beads.size(); j++) {
        char ch = beads[j - 1];
        if (ch == 'a') a++;
        else if (ch == 'b') b++;
        else c++;
        long long key = pack(a - b, b - c);
        auto it = first.find(key);
        if (it != first.end()) best = max(best, j - it->second);
        else first[key] = j;
    }
    return best;
}
```
