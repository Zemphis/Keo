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

Writing the
O(n²) double loop, which is too slow for $10^5$ codes.

```python
def count_odd_pairs(codes: list[int]) -> int:
    odd = sum(1 for c in codes if c.bit_count() % 2)
    # popcount(a ^ b) is odd exactly when a and b have popcounts of different parity.
    return odd * (len(codes) - odd)
```
