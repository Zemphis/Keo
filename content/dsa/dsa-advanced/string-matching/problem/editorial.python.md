## Intuition

Storing every length-`k` substring in a set of strings costs $O(n \cdot k)$ time and memory, up to $10^{10}$ when `k` is
large. A rolling hash represents each window by a number, updated in $O(1)$ per slide, so the whole scan is $O(n)$ and the
set holds numbers instead of strings.

## Algorithm

1. If `k > n`, return 0.
2. Compute the polynomial hash of the first window, using two different moduli (and bases) at once.
3. Slide the window: remove the outgoing character's contribution (`char · B^(k-1)`), multiply by `B`, add the incoming
   character, for each hash.
4. Insert the pair of hashes, as a tuple `(h1, h2)`, into a set. The answer is its
   size.

## Why it's correct

Equal substrings always produce equal hash pairs, so every distinct substring contributes exactly one key, provided no two
**different** substrings produce the same pair. With two independent moduli near $10^9$, the chance of such a collision
among $10^5$ windows is tiny (on the order of $10^{-8}$), which is why double hashing is standard for this kind of
counting. Packing is collision-free: `h1 < M1` and `h2 < M2`, so `h1 * M2 + h2` is unique per pair and below $2^{63}$.

## Complexity

- Time: $O(n)$ expected.
- Space: $O(n)$ for the set.

## Common mistakes

A single hash with a modulus near $10^9$ and many windows can collide and undercount. (In C++ the subtraction can go negative and needs `+ M`; Python's `%` never returns a negative number.) Comparing actual strings for every window brings back the $O(nk)$ cost.

```python
def distinct_fragments(signal: str, k: int) -> int:
    n = len(signal)
    if k > n:
        return 0
    # Two independent polynomial hashes; a collision would need both to collide at once.
    m1, m2, b1, b2 = 1_000_000_007, 998_244_353, 131, 137
    p1 = pow(b1, k - 1, m1)  # B^(k-1) for each modulus
    p2 = pow(b2, k - 1, m2)
    codes = [ord(c) for c in signal]
    h1 = h2 = 0
    for c in codes[:k]:
        h1 = (h1 * b1 + c) % m1
        h2 = (h2 * b2 + c) % m2
    seen = {(h1, h2)}
    for i in range(n - k):
        out, new = codes[i], codes[i + k]
        h1 = ((h1 - out * p1) * b1 + new) % m1  # Python's % is never negative
        h2 = ((h2 - out * p2) * b2 + new) % m2
        seen.add((h1, h2))
    return len(seen)
```
