## Intuition

Comparing every pair is $O(n^2)$, up to $5 \times 10^9$ pairs. The key fact: the number of 1 bits in `a ^ b` equals
`popcount(a) + popcount(b) - 2 * popcount(a & b)`, since bits set in both cancel. Subtracting an even number doesn't change
parity, so `popcount(a ^ b)` is odd exactly when one of `a`, `b` has an odd popcount and the other an even one.

## Algorithm

1. Count the codes with odd popcount (`odd`) and with even popcount (`even`).
2. Every interfering pair takes one code from each group: return `odd * even`.

## Why it's correct

By the parity argument, a pair interferes if and only if its two codes are in different groups, and the number of pairs
with one element from each group is the product of the group sizes.

## Complexity

- Time: $O(n)$ (popcount is a single instruction).
- Space: $O(1)$.

## Common mistakes

Using `int` for the product: with $5 \times 10^4$ codes in each group there are $2.5 \times 10^9$ pairs. Writing the
O(n²) double loop, which is too slow for $10^5$ codes.

```cpp
long long countOddPairs(const vector<int>& codes) {
    long long odd = 0, even = 0;
    for (int c : codes) {
        if (__builtin_popcount((unsigned)c) % 2) odd++;
        else even++;
    }
    return odd * even;
}
```
