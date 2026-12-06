## Intuition

Whether two names share a letter depends only on the **sets** of letters they use. A set of lowercase letters fits in 26 bits,
so each name becomes one integer, and "no letter in common" becomes "the AND of the two integers is 0", a single instruction.

## Algorithm

1. For each name, build `mask[i]` by setting bit `c - 'a'` for every character `c`.
2. For every pair `i < j`, count it if `(mask[i] & mask[j]) == 0`.

## Why it's correct

Bit `k` is set in `mask[i]` exactly when letter `k` appears in name `i`, so bit `k` is set in `mask[i] & mask[j]` exactly when
both names contain letter `k`. The AND is zero exactly when no letter appears in both. Every pair is checked once.

## Complexity

- Time: $O(n \cdot L + n^2)$: about 2 million AND operations for 2000 names.
- Space: $O(n)$ for the masks.

## Common mistakes

Comparing names character by character for every pair, $O(n^2 \cdot L^2)$ in the simplest version, which is slow at the upper
limits. Writing `mask[i] & mask[j] == 0` without parentheses (`==` binds first). Returning `int` is safe here, but the count
of pairs grows quadratically, so `long long` is the habit to keep.

```cpp
long long freshPairs(const vector<string>& names) {
    int n = names.size();
    vector<int> mask(n, 0);
    for (int i = 0; i < n; i++)
        for (char c : names[i]) mask[i] |= 1 << (c - 'a');
    long long count = 0;
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            if ((mask[i] & mask[j]) == 0) count++;
    return count;
}
```
