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
limits. Writing `mask[i] & mask[j] == 0` without parentheses (`==` binds first).

```python
def fresh_pairs(names: list[str]) -> int:
    masks = []  # bit c is set when letter 'a' + c appears in the name
    for name in names:
        mask = 0
        for ch in name:
            mask |= 1 << (ord(ch) - ord("a"))
        masks.append(mask)
    count = 0
    for i in range(len(masks)):
        mi = masks[i]
        for j in range(i + 1, len(masks)):
            if mi & masks[j] == 0:  # no letter in common
                count += 1
    return count
```
